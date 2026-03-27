// ─── XP System ────────────────────────────────────────────────────────────────

const XP_KEY = "ss_xp";
const XP_HISTORY_KEY = "ss_xp_history";

export interface XPEntry {
  date: string;
  reason: string;
  amount: number;
}

export interface XPLevel {
  level: number;
  title: string;
  nextLevelXP: number;
  currentLevelMinXP: number;
}

const LEVEL_THRESHOLDS: Array<{ minXP: number; title: string }> = [
  { minXP: 0, title: "Beginner" },
  { minXP: 101, title: "Learner" },
  { minXP: 301, title: "Scholar" },
  { minXP: 601, title: "Expert" },
  { minXP: 1001, title: "Master" },
];

export const XP_VALUES = {
  LOG_SESSION: 20,
  COMPLETE_REVISION: 30,
  SEVEN_DAY_STREAK: 100,
  ADD_SUBJECT: 10,
  BADGE_UNLOCK: 50,
};

export function getTotalXP(): number {
  const raw = localStorage.getItem(XP_KEY);
  return raw ? Number.parseInt(raw, 10) : 0;
}

export function addXP(reason: string, amount: number): void {
  const total = getTotalXP() + amount;
  localStorage.setItem(XP_KEY, total.toString());
  const history = getXPHistory();
  history.push({ date: new Date().toISOString(), reason, amount });
  localStorage.setItem(XP_HISTORY_KEY, JSON.stringify(history));
  window.dispatchEvent(new CustomEvent("ss_xp_update"));
}

export function getXPHistory(): XPEntry[] {
  try {
    const raw = localStorage.getItem(XP_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as XPEntry[]) : [];
  } catch {
    return [];
  }
}

export function getXPLevel(): XPLevel {
  const total = getTotalXP();
  let levelIdx = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (total >= LEVEL_THRESHOLDS[i].minXP) {
      levelIdx = i;
      break;
    }
  }
  const current = LEVEL_THRESHOLDS[levelIdx];
  const next = LEVEL_THRESHOLDS[levelIdx + 1];
  return {
    level: levelIdx + 1,
    title: current.title,
    nextLevelXP: next ? next.minXP : current.minXP + 500,
    currentLevelMinXP: current.minXP,
  };
}

export function getWeeklyXP(): number {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(
    now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1),
  );
  startOfWeek.setHours(0, 0, 0, 0);
  return getXPHistory()
    .filter((e) => new Date(e.date) >= startOfWeek)
    .reduce((sum, e) => sum + e.amount, 0);
}
