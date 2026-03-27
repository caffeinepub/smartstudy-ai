import type { DailyLog, Subject } from "../backend";

// ─── Focus Score ──────────────────────────────────────────────────────────────

export function calcFocusScore(logs: DailyLog[]): number {
  if (logs.length === 0) return 0;

  const recent = logs.slice(-7); // last 7 logs
  let totalCompletion = 0;
  let totalImprovement = 0;
  let improvedCount = 0;

  for (let i = 0; i < recent.length; i++) {
    totalCompletion += Number(recent[i].completionPercent);
    if (
      i > 0 &&
      recent[i].mockTestScore !== undefined &&
      recent[i - 1].mockTestScore !== undefined
    ) {
      const diff =
        Number(recent[i].mockTestScore!) - Number(recent[i - 1].mockTestScore!);
      totalImprovement += diff;
      improvedCount++;
    }
  }

  const avgCompletion = totalCompletion / recent.length;
  const avgImprovement =
    improvedCount > 0 ? totalImprovement / improvedCount : 0;
  const normalizedImprovement = Math.min(Math.max(avgImprovement + 50, 0), 100);

  return Math.round((avgCompletion + normalizedImprovement) / 2);
}

// ─── Predicted Score ─────────────────────────────────────────────────────────

export function calcPredictedScore(logs: DailyLog[]): number {
  if (logs.length === 0) return 50;

  const recent = logs.slice(-7);
  const avgHours =
    recent.reduce((s, l) => s + Number(l.actualHours), 0) / recent.length;
  const avgCompletion =
    recent.reduce((s, l) => s + Number(l.completionPercent), 0) / recent.length;
  const testLogs = recent.filter((l) => l.mockTestScore !== undefined);
  const avgTestScore =
    testLogs.length > 0
      ? testLogs.reduce((s, l) => s + Number(l.mockTestScore!), 0) /
        testLogs.length
      : 60;

  const predicted =
    40 + avgHours * 3 + avgTestScore * 0.4 + avgCompletion * 0.2;
  return Math.min(Math.round(predicted), 100);
}

// ─── Days Left ───────────────────────────────────────────────────────────────

export function daysUntilExam(subjects: Subject[]): number {
  if (subjects.length === 0) return 0;
  const now = Date.now() * 1_000_000;
  const upcoming = subjects
    .map((s) => Number(s.targetExamDate))
    .filter((d) => d > now)
    .sort((a, b) => a - b);
  if (upcoming.length === 0) return 0;
  const ms = (upcoming[0] - now) / 1_000_000;
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

// ─── Streak ───────────────────────────────────────────────────────────────────

export function calcStreak(logs: DailyLog[]): number {
  if (logs.length === 0) return 0;

  // Group by day
  const dayMap = new Map<string, boolean>();
  for (const log of logs) {
    if (Number(log.actualHours) > 0) {
      const d = new Date(Number(log.date) / 1_000_000);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      dayMap.set(key, true);
    }
  }

  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (dayMap.has(key)) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

// ─── Overall Focus Score ────────────────────────────────────────────────────

export function calcOverallFocusScore(allLogs: DailyLog[]): number {
  if (allLogs.length === 0) return 72; // Default for demo
  return calcFocusScore(allLogs);
}

// ─── Revision Schedule ───────────────────────────────────────────────────────

export interface RevisionEvent {
  date: Date;
  type: "study" | "quickRevision" | "deepRevision" | "mockTest";
  label: string;
  dayOffset: number;
}

export function getRevisionSchedule(_subject?: Subject): RevisionEvent[] {
  // Base date: exam date minus some reasonable start
  // We use "now" as start date for simplicity
  const startMs = Date.now();
  const offsets: Array<{
    offset: number;
    type: RevisionEvent["type"];
    label: string;
  }> = [
    { offset: 0, type: "study", label: "Initial Study" },
    { offset: 3, type: "quickRevision", label: "Quick Revision" },
    { offset: 7, type: "deepRevision", label: "Deep Revision" },
    { offset: 15, type: "mockTest", label: "Mock Test" },
  ];

  return offsets.map(({ offset, type, label }) => {
    const d = new Date(startMs);
    d.setDate(d.getDate() + offset);
    return { date: d, type, label, dayOffset: offset };
  });
}

// ─── Greeting ────────────────────────────────────────────────────────────────

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ─── Color for calendar day ───────────────────────────────────────────────────

export function getCalendarDayColor(
  logs: DailyLog[],
  date: Date,
): "green" | "yellow" | "red" | "gray" {
  const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const dayLogs = logs.filter((l) => {
    const d = new Date(Number(l.date) / 1_000_000);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` === key;
  });

  if (dayLogs.length === 0) return "gray";

  const avg =
    dayLogs.reduce((s, l) => s + Number(l.completionPercent), 0) /
    dayLogs.length;
  if (avg >= 80) return "green";
  if (avg >= 40) return "yellow";
  return "red";
}
