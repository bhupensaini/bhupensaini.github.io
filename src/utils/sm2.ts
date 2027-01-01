import type { Question, ReviewRating } from '../types/question';

export interface ReviewStatusInfo {
  state: 'overdue' | 'due' | 'upcoming' | 'unscheduled';
  label: string;
  daysDiff: number;
}

const DAY_MS = 86_400_000;

export function getReviewStatus(q: Question): ReviewStatusInfo {
  if (!q.nextReviewAt) {
    return { state: 'unscheduled', label: 'Not scheduled', daysDiff: 9999 };
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const revDate = new Date(q.nextReviewAt);
  if (Number.isNaN(revDate.getTime())) {
    return { state: 'unscheduled', label: 'Not scheduled', daysDiff: 9999 };
  }
  const revStart = new Date(revDate.getFullYear(), revDate.getMonth(), revDate.getDate()).getTime();
  const daysDiff = Math.round((revStart - todayStart) / DAY_MS);

  if (daysDiff < 0) {
    return {
      state: 'overdue',
      label: `${Math.abs(daysDiff)}d overdue`,
      daysDiff,
    };
  }
  if (daysDiff === 0) {
    return { state: 'due', label: 'Due today', daysDiff: 0 };
  }
  return {
    state: 'upcoming',
    label: daysDiff === 1 ? 'Tomorrow' : `In ${daysDiff}d`,
    daysDiff,
  };
}

export function isQuestionDue(q: Question): boolean {
  const { state } = getReviewStatus(q);
  return state === 'overdue' || state === 'due';
}

export function applySm2Rating(q: Question, rating: ReviewRating): Question {
  const nowIso = new Date().toISOString();
  let ease = q.easeFactor || 2.5;
  let interval = q.intervalDays || 0;
  let reviewCount = q.reviewCount || 0;

  if (rating === 'again') {
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
    reviewCount = 0;
  } else if (rating === 'hard') {
    interval = reviewCount === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
    reviewCount += 1;
  } else if (rating === 'good') {
    if (reviewCount === 0) interval = 1;
    else if (reviewCount === 1) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    reviewCount += 1;
  } else {
    // easy
    if (reviewCount === 0) interval = 4;
    else interval = Math.max(2, Math.round(interval * ease * 1.3));
    ease = ease + 0.15;
    reviewCount += 1;
  }

  const nextReviewAt = new Date(Date.now() + interval * DAY_MS).toISOString();
  const nextStatus = rating === 'again' ? 'To Revisit' : q.status === 'To Revisit' && rating !== 'hard' ? 'Solved' : q.status;

  return {
    ...q,
    status: nextStatus,
    intervalDays: interval,
    easeFactor: Number(ease.toFixed(2)),
    reviewCount,
    lastReviewedAt: nowIso,
    nextReviewAt,
    reviewHistory: [...(q.reviewHistory || []), nowIso],
    updatedAt: nowIso,
  };
}
