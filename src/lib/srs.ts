import type { Memo, Section } from "../types";

/** Review ladder, in days. Matches the classic memorize-by-heart schedule. */
export const REVIEW_INTERVALS = [1, 3, 7, 18, 45, 120];

export function todayISO(date = new Date()): string {
  const copy = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return copy.toISOString().slice(0, 10);
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return todayISO(date);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISO(fromISO).getTime();
  const to = parseISO(toISO).getTime();
  return Math.round((to - from) / 86400000);
}

export function relativeDueLabel(dueISO: string, today = todayISO()): string {
  const diff = daysBetween(today, dueISO);
  if (diff < -1) return `${Math.abs(diff)} days overdue`;
  if (diff === -1) return "Due yesterday";
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff <= 30) return `Due in ${diff} days`;
  const date = parseISO(dueISO);
  return `Due ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export function isDue(memo: Memo, today = todayISO()): boolean {
  return memo.due <= today;
}

export function nextStep(step: number, score: number): number {
  if (score >= 85) return Math.min(REVIEW_INTERVALS.length - 1, step + 1);
  if (score >= 60) return step;
  return Math.max(0, step - 1);
}

export function intervalLabel(step: number): string {
  const days = REVIEW_INTERVALS[Math.min(step, REVIEW_INTERVALS.length - 1)];
  return days >= 60 ? `${days} days` : `${days} day${days === 1 ? "" : "s"}`;
}

/**
 * Next due date. A target deadline compresses the remaining ladder so the text
 * is ready in time — the "plan weeks ahead" feature, no upgrade required.
 */
export function dueFor(memo: Memo, step: number, today = todayISO()): string {
  if (memo.deadline && memo.deadline > today) {
    const remainingDays = daysBetween(today, memo.deadline);
    const remainingSteps = Math.max(1, REVIEW_INTERVALS.length - 1 - step);
    const spacing = Math.max(1, Math.min(remainingDays, Math.round(remainingDays / remainingSteps)));
    return addDays(today, spacing);
  }
  const interval = REVIEW_INTERVALS[Math.min(step, REVIEW_INTERVALS.length - 1)];
  return addDays(today, interval);
}

export function memoMastery(sections: Section[]): number {
  if (!sections.length) return 0;
  const totalWords = sections.reduce((sum, s) => sum + Math.max(1, s.text.split(/\s+/).length), 0);
  const weighted = sections.reduce(
    (sum, s) => sum + s.mastery * Math.max(1, s.text.split(/\s+/).length),
    0,
  );
  return Math.round(weighted / Math.max(1, totalWords));
}

export function masteryLabel(mastery: number): string {
  if (mastery >= 90) return "Mastered";
  if (mastery >= 65) return "Strong";
  if (mastery >= 30) return "Learning";
  if (mastery > 0) return "Getting started";
  return "New";
}

export function deadlineInfo(memo: Memo, today = todayISO()): string | null {
  if (!memo.deadline) return null;
  const diff = daysBetween(today, memo.deadline);
  const date = parseISO(memo.deadline).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
  if (diff < 0) return `${date} · passed`;
  if (diff === 0) return `${date} · today`;
  return `${date} · ${diff} day${diff === 1 ? "" : "s"} left`;
}

export function streakDays(dates: string[], today = todayISO()): number {
  const unique = [...new Set(dates)].sort();
  if (!unique.length) return 0;
  const set = new Set(unique);
  let streak = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
