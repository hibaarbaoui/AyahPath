import { appClient } from "@/api/ayahpathClient";
import { addDays, todayISO } from "@/lib/quran-client";

// Spaced repetition ladder, in days. A verse climbs one step per "easy"
// review and drops back to the first step when it is reported as difficult.
export const INTERVALS = [1, 3, 7, 14, 30, 60, 120, 240];

export const ASSESSMENTS = [
  { id: "easy", label: "Easy", hint: "Climb one step" },
  { id: "needs_practice", label: "Needs practice", hint: "Repeat this interval" },
  { id: "difficult", label: "Difficult", hint: "Reset to one day" },
];

export const MASTERY = [
  { min: 60, label: "Strong", chip: "bg-primary/10 text-primary" },
  { min: 14, label: "Solid", chip: "bg-chart-3/15 text-chart-3" },
  { min: 3, label: "Building", chip: "bg-gold/15 text-gold" },
  { min: 0, label: "Fragile", chip: "bg-destructive/10 text-destructive" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ladderIndex(interval) {
  const value = Number(interval) || INTERVALS[0];
  let index = 0;
  INTERVALS.forEach((step, i) => {
    if (step <= value) index = i;
  });
  return index;
}

export function nextInterval(current, assessment) {
  const index = ladderIndex(current);
  if (assessment === "easy") return INTERVALS[Math.min(INTERVALS.length - 1, index + 1)];
  if (assessment === "needs_practice") return INTERVALS[index];
  return INTERVALS[0];
}

export function masteryOf(interval) {
  const value = Number(interval) || INTERVALS[0];
  return MASTERY.find((step) => value >= step.min) || MASTERY[MASTERY.length - 1];
}

// Everything the scheduler writes back to a Revision after one review.
export function planReview(revision, assessment, today = todayISO()) {
  const interval = nextInterval(revision?.interval_days, assessment);
  return {
    status: "pending",
    last_reviewed: today,
    due_date: addDays(today, interval),
    interval_days: interval,
    assessment,
    review_count: (revision?.review_count || 0) + 1,
    lapses: (revision?.lapses || 0) + (assessment === "difficult" ? 1 : 0),
  };
}

export function newRevision(verse, dueDate = todayISO()) {
  return {
    surah: verse.surah,
    surah_name: verse.surah_name,
    ayah: verse.ayah,
    arabic: verse.arabic,
    status: "pending",
    due_date: dueDate,
    interval_days: INTERVALS[0],
    review_count: 0,
    lapses: 0,
  };
}

export function buildForecast(revisions, today = todayISO(), days = 7) {
  const pending = revisions.filter((r) => r.status === "pending");
  return Array.from({ length: days }, (_, offset) => {
    const date = addDays(today, offset);
    const count =
      offset === 0
        ? pending.filter((r) => r.due_date && r.due_date <= today).length
        : pending.filter((r) => r.due_date === date).length;
    return {
      date,
      count,
      label: offset === 0 ? "Today" : WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()],
    };
  });
}

export function revisionStreak(dates, today = todayISO()) {
  const reviewed = new Set(dates.filter(Boolean));
  let cursor = reviewed.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (reviewed.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

// Puts a freshly memorized verse on the schedule without disturbing one that
// is already there.
export async function ensureRevisionForVerse(verse, dueDate = addDays(todayISO(), 1)) {
  const page = await appClient.entities.Revision.filter(
    { surah: verse.surah, ayah: verse.ayah },
    { limit: 1 }
  );
  const existing = (page?.items ?? page ?? [])[0];
  if (existing) return existing;
  return appClient.entities.Revision.create(newRevision(verse, dueDate));
}