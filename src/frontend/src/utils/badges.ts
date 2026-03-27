import { getAllLogs } from "./localStore";
import { getSubjects } from "./localStore";
import { calcStreak } from "./studyUtils";
import { getTotalXP } from "./xpSystem";

// ─── Badge definitions ─────────────────────────────────────────────────────────

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const ALL_BADGES: BadgeDef[] = [
  {
    id: "first_session",
    title: "First Session",
    description: "Log your first study session",
    icon: "🎯",
  },
  {
    id: "streak_7",
    title: "7-Day Streak",
    description: "Maintain a 7 day study streak",
    icon: "🔥",
  },
  {
    id: "centurion",
    title: "Study Centurion",
    description: "Study 100 total hours",
    icon: "💯",
  },
  {
    id: "subject_master",
    title: "Subject Master",
    description: "Add 5 subjects",
    icon: "📚",
  },
  {
    id: "streak_30",
    title: "Consistent",
    description: "Maintain a 30 day streak",
    icon: "🏆",
  },
  {
    id: "perfect_week",
    title: "Perfect Week",
    description: "Log sessions 7 days in a row",
    icon: "⭐",
  },
  {
    id: "xp_hunter",
    title: "XP Hunter",
    description: "Reach 500 XP",
    icon: "💎",
  },
];

const BADGES_KEY = "ss_badges";

export function getUnlockedBadges(): string[] {
  try {
    const raw = localStorage.getItem(BADGES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function unlockBadge(id: string): boolean {
  const unlocked = getUnlockedBadges();
  if (unlocked.includes(id)) return false;
  unlocked.push(id);
  localStorage.setItem(BADGES_KEY, JSON.stringify(unlocked));
  window.dispatchEvent(new CustomEvent("ss_badge_unlock", { detail: { id } }));
  return true;
}

export function checkAndUnlockBadges(): string[] {
  const newlyUnlocked: string[] = [];
  const logs = getAllLogs();
  const subjects = getSubjects();
  const streak = calcStreak(logs);
  const totalHours = logs.reduce((s, l) => s + Number(l.actualHours) / 100, 0);
  const totalXP = getTotalXP();

  // First session
  if (logs.length >= 1 && unlockBadge("first_session"))
    newlyUnlocked.push("first_session");
  // 7-day streak
  if (streak >= 7 && unlockBadge("streak_7")) newlyUnlocked.push("streak_7");
  // 100 hours
  if (totalHours >= 100 && unlockBadge("centurion"))
    newlyUnlocked.push("centurion");
  // 5 subjects
  if (subjects.length >= 5 && unlockBadge("subject_master"))
    newlyUnlocked.push("subject_master");
  // 30 day streak
  if (streak >= 30 && unlockBadge("streak_30")) newlyUnlocked.push("streak_30");
  // Perfect week = streak >= 7 (same as 7-day streak badge)
  if (streak >= 7 && unlockBadge("perfect_week"))
    newlyUnlocked.push("perfect_week");
  // XP Hunter
  if (totalXP >= 500 && unlockBadge("xp_hunter"))
    newlyUnlocked.push("xp_hunter");

  return newlyUnlocked;
}
