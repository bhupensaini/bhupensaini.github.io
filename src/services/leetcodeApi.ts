import { GIST_FILENAME } from '../constants/presets';
import type {
  Difficulty,
  GistConfig,
  LeetCodeProfileStats,
  LeetCodeSubmissionItem,
  LeetCodeSyncResult,
  Question,
} from '../types/question';
import { extractSlugFromUrl, generateId, normalizeTitleKey, uniqueStrings } from '../utils/format';
import { inferPatterns } from '../utils/patternDetector';
import { isGistConnected } from './gistApi';
import { normalizeQuestion } from './storage';

export type EndpointMode = 'auto' | 'alfa' | 'faisal' | 'custom';

async function fetchWithTimeout(url: string, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function parseDifficulty(val: unknown): Difficulty | undefined {
  const s = String(val || '').toLowerCase();
  if (s === 'easy') return 'Easy';
  if (s === 'medium') return 'Medium';
  if (s === 'hard') return 'Hard';
  return undefined;
}

function extractTopics(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return uniqueStrings(
    raw
      .map((item) => (typeof item === 'string' ? item : (item as { name?: string })?.name || ''))
      .filter(Boolean),
  );
}

export async function fetchLeetCodeProfile(username: string): Promise<LeetCodeProfileStats | null> {
  const encoded = encodeURIComponent(username.trim());
  const candidates = [
    `https://alfa-leetcode-api.onrender.com/${encoded}/solved`,
    `https://leetcode-api-faisalshohag.vercel.app/${encoded}`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetchWithTimeout(url, 12000);
      if (!res.ok) continue;
      const data = await res.json();
      if (typeof data.solvedProblem === 'number' || typeof data.totalSolved === 'number') {
        return {
          username: username.trim(),
          totalSolved: Number(data.solvedProblem ?? data.totalSolved ?? 0),
          easySolved: Number(data.easySolved ?? 0),
          mediumSolved: Number(data.mediumSolved ?? 0),
          hardSolved: Number(data.hardSolved ?? 0),
          ranking: data.ranking ? Number(data.ranking) : undefined,
        };
      }
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

export async function fetchProblemDetails(
  titleSlug: string,
): Promise<{ number: number | null; difficulty?: Difficulty; topics: string[] } | null> {
  try {
    const res = await fetchWithTimeout(
      `https://alfa-leetcode-api.onrender.com/select?titleSlug=${encodeURIComponent(titleSlug)}`,
      10000,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const num = data.questionId ?? data.questionFrontendId;
    return {
      number: num && Number.isFinite(Number(num)) ? Number(num) : null,
      difficulty: parseDifficulty(data.difficulty),
      topics: extractTopics(data.topicTags),
    };
  } catch {
    return null;
  }
}

async function fetchSubmissionsFromEndpoint(url: string): Promise<LeetCodeSubmissionItem[]> {
  const res = await fetchWithTimeout(url, 15000);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  if (Array.isArray(data.submission)) {
    return data.submission.map((s: Record<string, unknown>) => ({
      title: String(s.title || ''),
      titleSlug: String(s.titleSlug || ''),
      timestamp: s.timestamp ? Number(s.timestamp) * 1000 : Date.now(),
      lang: String(s.lang || ''),
      difficulty: parseDifficulty(s.difficulty),
      topics: extractTopics(s.topicTags),
    }));
  }

  if (Array.isArray(data.recentSubmissions)) {
    return data.recentSubmissions
      .filter((s: Record<string, unknown>) => s.statusDisplay === 'Accepted')
      .map((s: Record<string, unknown>) => ({
        title: String(s.title || ''),
        titleSlug: String(s.titleSlug || ''),
        timestamp: s.timestamp ? Number(s.timestamp) * 1000 : Date.now(),
        lang: String(s.lang || ''),
      }));
  }

  if (Array.isArray(data)) {
    return data
      .filter((s: Record<string, unknown>) => !s.statusDisplay || s.statusDisplay === 'Accepted')
      .map((s: Record<string, unknown>) => ({
        title: String(s.title || ''),
        titleSlug: String(s.titleSlug || ''),
        timestamp: s.timestamp ? Number(s.timestamp) * 1000 : Date.now(),
        lang: String(s.lang || ''),
        number: s.frontendQuestionId ? Number(s.frontendQuestionId) : null,
        difficulty: parseDifficulty(s.difficulty),
        topics: extractTopics(s.topicTags),
      }));
  }

  throw new Error('Unexpected response format');
}

export async function syncRecentFromLeetCode(opts: {
  username: string;
  endpointMode: EndpointMode;
  customUrl?: string;
  enrichDetails?: boolean;
  existingQuestions: Question[];
  onProgress?: (msg: string) => void;
}): Promise<{ questions: Question[]; result: LeetCodeSyncResult }> {
  const { username, endpointMode, customUrl, enrichDetails, existingQuestions, onProgress } = opts;
  const encodedUser = encodeURIComponent(username.trim());
  const alfaUrl = `https://alfa-leetcode-api.onrender.com/${encodedUser}/acSubmission?limit=20`;
  const faisalUrl = `https://leetcode-api-faisalshohag.vercel.app/${encodedUser}`;

  let endpoints: string[] = [];
  if (endpointMode === 'alfa') endpoints = [alfaUrl];
  else if (endpointMode === 'faisal') endpoints = [faisalUrl];
  else if (endpointMode === 'custom') {
    if (!customUrl?.trim()) throw new Error('Please enter a custom proxy endpoint URL.');
    endpoints = [customUrl.trim().replace(/\{username\}/gi, encodedUser)];
  } else {
    endpoints = [alfaUrl, faisalUrl];
  }

  onProgress?.('Fetching accepted submissions from LeetCode...');
  let submissions: LeetCodeSubmissionItem[] | null = null;
  let lastError: unknown = null;

  for (const url of endpoints) {
    try {
      submissions = await fetchSubmissionsFromEndpoint(url);
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!submissions) {
    const msg = lastError instanceof Error ? lastError.message : 'Network or CORS error';
    throw new Error(
      `Could not reach public LeetCode proxy (${msg}). Try again in a few seconds, or use the Full History Bookmarklet tab.`,
    );
  }

  onProgress?.('Fetching LeetCode profile stats...');
  const profile = await fetchLeetCodeProfile(username);

  const bySlug = new Map<string, Question>();
  const byTitle = new Map<string, Question>();
  existingQuestions.forEach((q) => {
    const slug = extractSlugFromUrl(q.url);
    if (slug) bySlug.set(slug, q);
    const tKey = normalizeTitleKey(q.title);
    if (tKey) byTitle.set(tKey, q);
  });

  const nextQuestions = [...existingQuestions];
  const seenBatch = new Set<string>();
  const addedTitles: string[] = [];
  let updated = 0;
  let skipped = 0;

  const now = new Date().toISOString();
  const nextRev = new Date(Date.now() + 3 * 86_400_000).toISOString();

  // Optional detail enrichment for up to 12 new/untagged problems so we stay gentle on free proxies
  let enrichedCount = 0;

  for (const sub of submissions) {
    if (!sub.title && !sub.titleSlug) continue;
    const slug = sub.titleSlug.toLowerCase();
    if (slug && seenBatch.has(slug)) continue;
    if (slug) seenBatch.add(slug);

    const normTitle = normalizeTitleKey(sub.title);
    const existing = (slug && bySlug.get(slug)) || (normTitle ? byTitle.get(normTitle) : undefined);

    if (existing) {
      // Optionally enrich existing entries missing topics or number
      if (enrichDetails && slug && existing.topics.length === 0 && enrichedCount < 12) {
        onProgress?.(`Enriching tags for "${existing.title}"...`);
        const details = await fetchProblemDetails(slug);
        enrichedCount++;
        if (details && details.topics.length > 0) {
          const patterns = inferPatterns(existing.title, details.topics, existing.patterns);
          const idx = nextQuestions.findIndex((q) => q.id === existing.id);
          if (idx >= 0) {
            nextQuestions[idx] = {
              ...existing,
              number: existing.number ?? details.number,
              difficulty: details.difficulty || existing.difficulty,
              topics: details.topics,
              patterns,
              tags: details.topics,
              updatedAt: now,
            };
            updated++;
            continue;
          }
        }
      }
      skipped++;
      continue;
    }

    let number = sub.number ?? null;
    let difficulty: Difficulty = sub.difficulty || 'Medium';
    let topics = sub.topics ? [...sub.topics] : [];

    if (enrichDetails && slug && topics.length === 0 && enrichedCount < 12) {
      onProgress?.(`Fetching difficulty & topics for "${sub.title || slug}"...`);
      const details = await fetchProblemDetails(slug);
      enrichedCount++;
      if (details) {
        if (details.number) number = details.number;
        if (details.difficulty) difficulty = details.difficulty;
        if (details.topics.length > 0) topics = details.topics;
      }
    }

    const title = sub.title || slug;
    const patterns = inferPatterns(title, topics, sub.patterns || []);
    const solvedIso = sub.timestamp ? new Date(sub.timestamp).toISOString() : now;
    const newQ = normalizeQuestion({
      id: generateId('q'),
      number,
      title,
      url: slug ? `https://leetcode.com/problems/${slug}/` : '',
      difficulty,
      status: 'Solved',
      solveQuality: 'Solo',
      attempts: 1,
      timeSpentSec: 0,
      topics,
      patterns,
      tags: topics,
      companies: [],
      sheets: [],
      notes:
        topics.length > 0
          ? `Synced from LeetCode (@${username}).`
          : `Synced from LeetCode (@${username}). Use Edit or Full History Bookmarklet to populate difficulty & topic tags.`,
      approaches: [],
      nextReviewAt: nextRev,
      intervalDays: 3,
      easeFactor: 2.5,
      reviewCount: 0,
      lastReviewedAt: solvedIso,
      reviewHistory: [solvedIso],
      createdAt: solvedIso,
      updatedAt: now,
    });

    nextQuestions.unshift(newQ);
    if (slug) bySlug.set(slug, newQ);
    if (normTitle) byTitle.set(normTitle, newQ);
    addedTitles.push(title);
  }

  return {
    questions: nextQuestions,
    result: {
      added: addedTitles.length,
      updated,
      skipped,
      addedTitles,
      profile,
    },
  };
}

export function generateBookmarkletCode(mode: 'gist' | 'local', gistConfig: GistConfig): string {
  const useGist = mode === 'gist' && isGistConnected(gistConfig);
  const cfg = useGist
    ? { mode: 'gist', token: gistConfig.token, gistId: gistConfig.gistId, file: GIST_FILENAME }
    : { mode: 'local', file: GIST_FILENAME };

  const fnSource = `(async()=>{const C=${JSON.stringify(cfg)};const toast=(m,bg)=>{let d=document.getElementById('lt-sync-toast');if(!d){d=document.createElement('div');d.id='lt-sync-toast';d.style.cssText='position:fixed;bottom:20px;right:20px;z-index:999999;padding:12px 16px;border-radius:12px;font:600 13px/1.4 system-ui,sans-serif;color:#fff;box-shadow:0 10px 25px rgba(0,0,0,.35);max-width:360px;transition:all .2s';document.body.appendChild(d)}d.style.background=bg||'#1e293b';d.textContent=m;return d};if(!location.hostname.includes('leetcode.com')){toast('Open leetcode.com while logged in, then click this bookmarklet.','#e11d48');setTimeout(()=>{const d=document.getElementById('lt-sync-toast');if(d)d.remove()},4500);return}toast('LeetTrack: Fetching solved problems from LeetCode...','#4f46e5');try{let all=[];try{let skip=0,total=1;while(skip<total){const r=await fetch('https://leetcode.com/graphql',{method:'POST',headers:{'content-type':'application/json'},credentials:'include',body:JSON.stringify({query:'query($c:String,$l:Int,$s:Int,$f:QuestionListFilterInput){problemsetQuestionList:questionList(categorySlug:$c,limit:$l,skip:$s,filters:$f){total:totalNum questions:data{frontendQuestionId:questionFrontendId title titleSlug difficulty topicTags{name}}}}',variables:{c:'',l:100,s:skip,f:{status:'AC'}}})});if(!r.ok)throw 0;const j=await r.json();const ql=j.data&&j.data.problemsetQuestionList;if(!ql||!Array.isArray(ql.questions))throw 0;total=ql.total||0;all.push(...ql.questions);skip+=100;toast('LeetTrack: Fetched '+all.length+' / '+total+' solved...','#4f46e5');if(ql.questions.length<100)break}}catch{toast('LeetTrack: Using fallback endpoint...','#4f46e5');const r=await fetch('https://leetcode.com/api/problems/all/',{credentials:'include'});if(!r.ok)throw new Error('Not logged into LeetCode');const j=await r.json();const dm={1:'Easy',2:'Medium',3:'Hard'};all=(j.stat_status_pairs||[]).filter(p=>p.status==='ac').map(p=>({frontendQuestionId:String(p.stat.frontend_question_id||''),title:p.stat.question__title,titleSlug:p.stat.question__title_slug,difficulty:dm[p.difficulty&&p.difficulty.level]||'Medium',topicTags:[]}))}const now=new Date().toISOString();const nextRev=new Date(Date.now()+3*86400000).toISOString();const toSlug=u=>{const m=String(u||'').match(/\\/problems\\/([a-z0-9-]+)/i);return m?m[1].toLowerCase():''};const normT=t=>String(t||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'');const mkQ=p=>{const topics=(p.topicTags||[]).map(t=>t.name).filter(Boolean);return{id:'q_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),number:p.frontendQuestionId?Number(p.frontendQuestionId):null,title:p.title,url:'https://leetcode.com/problems/'+p.titleSlug+'/',difficulty:p.difficulty||'Medium',status:'Solved',solveQuality:'Solo',attempts:1,timeSpentSec:0,topics,tags:topics,patterns:[],companies:[],sheets:[],notes:'',approaches:[],nextReviewAt:nextRev,intervalDays:3,easeFactor:2.5,reviewCount:0,lastReviewedAt:null,reviewHistory:[],createdAt:now,updatedAt:now}};if(C.mode==='gist'){toast('LeetTrack: Merging with your GitHub Gist...','#4f46e5');const gr=await fetch('https://api.github.com/gists/'+C.gistId,{headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+C.token}});if(!gr.ok)throw new Error('GitHub Gist fetch failed ('+gr.status+')');const gd=await gr.json();const f=gd.files&&gd.files[C.file];let existing=[];if(f&&f.content){try{existing=JSON.parse(f.content)||[]}catch{existing=[]}}const bySlug=new Map(),byTitle=new Map();existing.forEach(q=>{const s=toSlug(q.url);if(s)bySlug.set(s,q);byTitle.set(normT(q.title),q)});let added=0;for(const p of all){const slug=(p.titleSlug||'').toLowerCase();const ex=bySlug.get(slug)||byTitle.get(normT(p.title));if(ex){const tags=(p.topicTags||[]).map(t=>t.name).filter(Boolean);if(tags.length&&(!ex.topics||!ex.topics.length)){ex.topics=tags;ex.tags=tags;ex.difficulty=p.difficulty||ex.difficulty;if(!ex.number&&p.frontendQuestionId)ex.number=Number(p.frontendQuestionId);ex.updatedAt=now}}else{const nq=mkQ(p);existing.unshift(nq);bySlug.set(slug,nq);added++}}const pr=await fetch('https://api.github.com/gists/'+C.gistId,{method:'PATCH',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+C.token,'Content-Type':'application/json'},body:JSON.stringify({files:{[C.file]:{content:JSON.stringify(existing,null,2)}}})});if(!pr.ok)throw new Error('GitHub Gist update failed ('+pr.status+')');toast('✓ LeetTrack synced! Added '+added+' new solved ('+existing.length+' total)','#059669')}else{const out=all.map(mkQ);const b=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='leettrack-leetcode-sync.json';document.body.appendChild(a);a.click();a.remove();toast('✓ Downloaded '+out.length+' solved! Import in LeetTrack → Data → Import JSON','#059669')}setTimeout(()=>{const d=document.getElementById('lt-sync-toast');if(d)d.remove()},6000)}catch(e){toast('LeetTrack Sync Error: '+(e.message||e),'#e11d48');setTimeout(()=>{const d=document.getElementById('lt-sync-toast');if(d)d.remove()},6000)}})();`;

  return `javascript:${encodeURIComponent(fnSource)}`;
}
