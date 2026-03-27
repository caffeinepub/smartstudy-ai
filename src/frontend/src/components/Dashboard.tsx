import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  CalendarDays,
  Flame,
  MessageCircle,
  Moon,
  Sparkles,
  Star,
  Sun,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Screen } from "../App";
import {
  useAllLogs,
  useSubjects,
  useUserProfile,
} from "../hooks/useLocalStore";
import {
  calcOverallFocusScore,
  calcStreak,
  daysUntilExam,
  getGreeting,
} from "../utils/studyUtils";
import { getTheme, toggleTheme } from "../utils/themeStore";
import { getTotalXP, getXPLevel } from "../utils/xpSystem";
import AIStudyPlan from "./AIStudyPlan";
import ProgressRing from "./ProgressRing";

const MOTIVATIONAL_QUOTES = [
  "The secret of getting ahead is getting started. — Mark Twain",
  "Success is the sum of small efforts repeated day in and day out.",
  "Don't watch the clock; do what it does. Keep going. — Sam Levenson",
  "Believe you can and you're halfway there. — Theodore Roosevelt",
  "It always seems impossible until it's done. — Nelson Mandela",
  "The expert in anything was once a beginner.",
  "Study hard, for the well is deep, and our brains are shallow.",
  "The more that you read, the more things you will know.",
];

function getDailyQuote() {
  const idx = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[idx];
}

// Burnout detection: check if focus is declining 3+ days in a row
function checkBurnout(): boolean {
  try {
    const raw = localStorage.getItem("ss_logs");
    if (!raw) return false;
    const allLogsMap = JSON.parse(raw) as Record<
      string,
      Array<{ date: string; completionPercent: string; mockTestScore?: string }>
    >;
    const allLogs = Object.values(allLogsMap).flat();

    const dayScores = new Map<string, number[]>();
    for (const log of allLogs) {
      const d = new Date(Number(log.date) / 1_000_000);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const completion = Number(log.completionPercent);
      const test = log.mockTestScore ? Number(log.mockTestScore) : completion;
      const score = (completion + test) / 2;
      const existing = dayScores.get(key) ?? [];
      existing.push(score);
      dayScores.set(key, existing);
    }

    const days: string[] = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    }

    const scores = days.map((k) => {
      const vals = dayScores.get(k);
      if (!vals || vals.length === 0) return null;
      return vals.reduce((s, v) => s + v, 0) / vals.length;
    });

    const valid = scores.filter((s): s is number => s !== null);
    if (valid.length < 3) return false;
    return valid[0] > valid[1] && valid[1] > valid[2];
  } catch {
    return false;
  }
}

interface DashboardProps {
  onNavigate: (screen: Screen) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { data: profile } = useUserProfile();
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: allLogs = [], isLoading: logsLoading } = useAllLogs();

  const [theme, setThemeState] = useState(() => getTheme());
  const [burnoutDismissed, setBurnoutDismissed] = useState(() => {
    const d = localStorage.getItem("ss_burnout_dismissed");
    return d ? Date.now() - Number(d) < 24 * 60 * 60 * 1000 : false;
  });
  const [xp, setXp] = useState(() => getTotalXP());

  const isLoading = subjectsLoading || logsLoading;

  const greeting = getGreeting();
  const focusScore = calcOverallFocusScore(allLogs);
  const daysLeft = daysUntilExam(subjects);
  const streak = profile
    ? Number(profile.streakCount) || calcStreak(allLogs)
    : calcStreak(allLogs);
  const quote = getDailyQuote();
  const xpLevel = getXPLevel();
  const xpProgress = Math.min(
    ((xp - xpLevel.currentLevelMinXP) /
      (xpLevel.nextLevelXP - xpLevel.currentLevelMinXP)) *
      100,
    100,
  );
  const burnoutActive = !burnoutDismissed && checkBurnout();

  useEffect(() => {
    const handler = () => {
      setXp(getTotalXP());
    };
    window.addEventListener("ss_xp_update", handler);
    return () => window.removeEventListener("ss_xp_update", handler);
  }, []);

  function handleToggleTheme() {
    const next = toggleTheme();
    setThemeState(next);
  }

  function dismissBurnout() {
    localStorage.setItem("ss_burnout_dismissed", Date.now().toString());
    setBurnoutDismissed(true);
  }

  const learningStyleLabel = {
    visual: "Visual Learner 🎥",
    theory: "Theory-Focused 📚",
    practice: "Practice-Based ✏️",
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-b border-border/50">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="text-lg">🧠</span>
            </div>
            <span className="font-bold font-display text-sm gradient-text">
              SmartStudy AI
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* XP Badge */}
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 border border-primary/20">
              <Star size={11} className="text-primary" />
              <span className="text-xs font-mono font-bold text-primary">
                {xp} XP
              </span>
            </div>
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="Toggle theme"
              data-ocid="dashboard.toggle"
            >
              {theme === "dark" ? (
                <Sun size={14} className="text-chart-4" />
              ) : (
                <Moon size={14} className="text-primary" />
              )}
            </button>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="max-w-md mx-auto px-4 pb-2">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
            <span>
              Lv.{xpLevel.level} {xpLevel.title}
            </span>
            <span>
              {xp} / {xpLevel.nextLevelXP} XP
            </span>
          </div>
          <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-5 space-y-5">
        {/* Burnout Banner */}
        {burnoutActive && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 bg-chart-4/15 border border-chart-4/40 rounded-2xl p-3"
            data-ocid="dashboard.panel"
          >
            <span className="text-lg mt-0.5">⚠️</span>
            <div className="flex-1 text-sm">
              <p className="font-semibold text-chart-4">Focus declining</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your focus has been dropping for 3 days. Consider taking a rest
                day or shorter study blocks.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissBurnout}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-ocid="dashboard.close_button"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}

        {/* Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-2xl font-bold font-display">
            {greeting}, <span className="gradient-text">Student</span> 👋
          </h1>
          {profile && (
            <p className="text-sm text-muted-foreground mt-1">
              {learningStyleLabel[profile.learningStyle]}
            </p>
          )}
        </motion.div>

        {/* Stat Cards */}
        {isLoading ? (
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-3 gap-3"
          >
            <StatCard
              icon={<CalendarDays size={18} className="text-chart-4" />}
              value={daysLeft > 0 ? daysLeft.toString() : "—"}
              label="Days Left"
              color="text-chart-4"
              bgColor="bg-chart-4/10"
            />
            <StatCard
              icon={<Flame size={18} className="text-chart-5" />}
              value={streak.toString()}
              label="Day Streak"
              color="text-chart-5"
              bgColor="bg-chart-5/10"
            />
            <div className="glass rounded-2xl p-3 flex flex-col items-center justify-center card-hover">
              <ProgressRing
                percentage={focusScore}
                size={64}
                strokeWidth={6}
                label="Focus"
              />
            </div>
          </motion.div>
        )}

        {/* Quote Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="glass rounded-2xl p-4 flex gap-3"
        >
          <Sparkles size={18} className="text-accent shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground italic">{quote}</p>
        </motion.div>

        {/* Today's Study Plan */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold font-display flex items-center gap-2">
              <BookOpen size={16} className="text-primary" />
              Today's Study Plan
            </h2>
            <Badge variant="outline" className="text-xs">
              {subjects.length} subjects
            </Badge>
          </div>

          {subjectsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : subjects.length === 0 ? (
            <EmptySubjectsState onNavigate={onNavigate} />
          ) : (
            <div className="space-y-3">
              {subjects.slice(0, 5).map((subject, idx) => {
                const subjectLogs = allLogs.filter(
                  (l) => l.subjectId === subject.name,
                );
                const todayLogs = subjectLogs.filter((l) => {
                  const d = new Date(Number(l.date) / 1_000_000);
                  const today = new Date();
                  return (
                    d.getFullYear() === today.getFullYear() &&
                    d.getMonth() === today.getMonth() &&
                    d.getDate() === today.getDate()
                  );
                });
                const completion =
                  todayLogs.length > 0
                    ? Math.max(
                        ...todayLogs.map((l) => Number(l.completionPercent)),
                      )
                    : 0;

                return (
                  <SubjectPlanCard
                    key={subject.name}
                    name={subject.name}
                    hours={Number(subject.dailyAllocatedHours)}
                    difficulty={Number(subject.difficulty)}
                    completion={completion}
                    delay={idx * 0.05}
                  />
                );
              })}
            </div>
          )}
        </motion.div>

        {/* AI Study Plan Section */}
        <AIStudyPlan />

        {/* Start Studying CTA */}
        {subjects.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Button
              className="w-full glow-purple text-base font-semibold py-6 font-display"
              onClick={() => onNavigate("more")}
              data-ocid="dashboard.primary_button"
            >
              <span className="mr-2">🚀</span> Start Studying
            </Button>
          </motion.div>
        )}

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <h2 className="font-semibold font-display mb-3">Quick Actions</h2>
          <div className="grid grid-cols-3 gap-3">
            <QuickActionCard
              icon={<MessageCircle size={20} className="text-primary" />}
              label="Chat AI"
              onClick={() => onNavigate("chat")}
              bg="bg-primary/10"
            />
            <QuickActionCard
              icon={<TrendingUp size={20} className="text-accent" />}
              label="Log Study"
              onClick={() => onNavigate("more")}
              bg="bg-accent/10"
            />
            <QuickActionCard
              icon={<Target size={20} className="text-chart-3" />}
              label="Analytics"
              onClick={() => onNavigate("analytics")}
              bg="bg-chart-3/10"
            />
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="text-center text-xs text-muted-foreground/50 py-4">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            Built with ❤️ using caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────────────

interface StatCardProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  color: string;
  bgColor: string;
}

function StatCard({ icon, value, label, color, bgColor }: StatCardProps) {
  return (
    <div className="glass rounded-2xl p-3 flex flex-col gap-2 card-hover">
      <div
        className={`w-8 h-8 rounded-lg ${bgColor} flex items-center justify-center`}
      >
        {icon}
      </div>
      <div>
        <p className={`text-xl font-bold font-mono ${color}`}>{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

interface SubjectPlanCardProps {
  name: string;
  hours: number;
  difficulty: number;
  completion: number;
  delay: number;
}

function SubjectPlanCard({
  name,
  hours,
  difficulty,
  completion,
  delay,
}: SubjectPlanCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="glass rounded-xl p-3 flex items-center gap-3"
    >
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
        <BookOpen size={16} className="text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="font-medium text-sm truncate font-display">{name}</p>
          <span className="text-xs text-muted-foreground ml-2 shrink-0">
            {hours}h
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${completion}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground shrink-0">
            {completion}%
          </span>
        </div>
      </div>
      <Badge
        className="text-xs shrink-0"
        variant={
          difficulty >= 7
            ? "destructive"
            : difficulty >= 4
              ? "secondary"
              : "outline"
        }
      >
        D{difficulty}
      </Badge>
    </motion.div>
  );
}

function QuickActionCard({
  icon,
  label,
  onClick,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  bg: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass rounded-2xl p-4 flex flex-col items-center gap-2 transition-all hover:scale-105 active:scale-95 min-h-[44px]"
    >
      <div
        className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}
      >
        {icon}
      </div>
      <span className="text-xs font-medium text-foreground">{label}</span>
    </button>
  );
}

function EmptySubjectsState({
  onNavigate,
}: { onNavigate: (screen: Screen) => void }) {
  return (
    <div className="glass rounded-2xl p-6 text-center">
      <div className="text-4xl mb-3">📚</div>
      <p className="font-medium font-display mb-1">No subjects yet</p>
      <p className="text-sm text-muted-foreground mb-4">
        Add your subjects to get a personalized study plan
      </p>
      <Button
        size="sm"
        onClick={() => onNavigate("more")}
        className="glow-purple"
        data-ocid="dashboard.secondary_button"
      >
        Add Subjects
      </Button>
    </div>
  );
}
