const ALLOWED_ORIGINS = [
  'https://bhupensaini.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
];

function getCorsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-LeetCode-Session',
    'Access-Control-Max-Age': '86400',
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const cors = getCorsHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const rawSession = request.headers.get('X-LeetCode-Session') || '';
    const cleanedSession = rawSession
      .trim()
      .replace(/^LEETCODE_SESSION=/i, '')
      .replace(/^["']|["']$/g, '')
      .trim();

    const upstreamHeaders = {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/',
      Origin: 'https://leetcode.com',
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    };

    if (cleanedSession) {
      upstreamHeaders.Cookie = `LEETCODE_SESSION=${cleanedSession}`;
    }

    const body = await request.text();
    const upstream = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: upstreamHeaders,
      body,
    });

    const data = await upstream.text();
    return new Response(data, {
      status: upstream.status,
      headers: {
        ...cors,
        'Content-Type': 'application/json',
      },
    });
  },
};
