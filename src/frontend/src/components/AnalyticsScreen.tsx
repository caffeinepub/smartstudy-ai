import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Award, Brain, Star, Target, TrendingUp, Trophy } from "lucide-react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyLog } from "../backend";
import { useAllLogs, useSubjects } from "../hooks/useLocalStore";
import { ALL_BADGES, getUnlockedBadges } from "../utils/badges";
import {
  calcOverallFocusScore,
  calcPredictedScore,
  calcStreak,
} from "../utils/studyUtils";
import {
  getTotalXP,
  getWeeklyXP,
  getXPHistory,
  getXPLevel,
} from "../utils/xpSystem";
import ProgressRing from "./ProgressRing";

// ─── Helpers ───────────────────────────────────────────────────────────────────

interface DayData {
  day: string;
  hours: number;
  key: string;
}

function getLast7DaysData(logs: DailyLog[]): DayData[] {
  const days: DayData[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayLogs = logs.filter((l) => {
      const ld = new Date(Number(l.date) / 1_000_000);
      return (
        ld.getFullYear() === d.getFullYear() &&
        ld.getMonth() === d.getMonth() &&
        ld.getDate() === d.getDate()
      );
    });
    // actualHours stored as centi-hours (x100)
    const totalHours = dayLogs.reduce(
      (s, l) => s + Number(l.actualHours) / 100,
      0,
    );
    days.push({ day: dayLabel, hours: Math.round(totalHours * 10) / 10, key });
  }
  return days;
}

function getWeeklyStats(logs: DailyLog[]) {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const weekLogs = logs.filter((l) => {
    const d = new Date(Number(l.date) / 1_000_000);
    return d >= monday && d <= sunday;
  });

  const totalHours = weekLogs.reduce(
    (s, l) => s + Number(l.actualHours) / 100,
    0,
  );
  const sessions = weekLogs.length;
  const avgFocus =
    sessions > 0
      ? Math.round(
          weekLogs.reduce((s, l) => {
            const comp = Number(l.completionPercent);
            const test = l.mockTestScore ? Number(l.mockTestScore) : comp;
            return s + (comp + test) / 2;
          }, 0) / sessions,
        )
      : 0;

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return {
    totalHours: Math.round(totalHours * 10) / 10,
    sessions,
    avgFocus,
    dateRange: `${formatDate(monday)} – ${formatDate(sunday)}`,
  };
}

// ─── Custom Tooltip ─────────────────────────────────────────────────────────────────

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border/60 rounded-xl px-3 py-2 text-xs shadow-card">
      <p className="font-semibold">{label}</p>
      <p className="text-primary">{payload[0].value}h studied</p>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────────────

export default function AnalyticsScreen() {
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: allLogs = [], isLoading: logsLoading } = useAllLogs();

  const isLoading = subjectsLoading || logsLoading;
  const chartData = getLast7DaysData(allLogs);
  const focusScore = calcOverallFocusScore(allLogs);
  const predictedScore = calcPredictedScore(allLogs);
  const streak = calcStreak(allLogs);
  const weekStats = getWeeklyStats(allLogs);
  const totalXP = getTotalXP();
  const xpLevel = getXPLevel();
  const xpHistory = getXPHistory().slice(-20).reverse();
  const weeklyXP = getWeeklyXP();
  const unlockedBadges = getUnlockedBadges();
  const totalHours = allLogs.reduce(
    (s, l) => s + Number(l.actualHours) / 100,
    0,
  );

  const maxHours = Math.max(...chartData.map((d) => d.hours), 1);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass border-b border-border/50 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center gap-2">
          <TrendingUp size={18} className="text-primary" />
          <h1 className="font-bold font-display">Analytics</h1>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-5 space-y-5">
        {/* Focus + Predicted */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 gap-3"
          >
            {/* Focus Score Ring */}
            <div className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
              <ProgressRing
                percentage={focusScore}
                size={110}
                strokeWidth={10}
                label="Focus"
                sublabel="score"
              />
              <p className="text-sm font-medium">
                {focusScore >= 75
                  ? "🌟 Excellent!"
                  : focusScore >= 50
                    ? "📈 Good progress"
                    : "⚡ Needs work"}
              </p>
            </div>

            {/* Predicted Score Ring */}
            <div className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
              <ProgressRing
                percentage={predictedScore}
                size={110}
                strokeWidth={10}
                color="oklch(0.72 0.22 196)"
                label="Exam"
                sublabel="predicted"
              />
              <Badge variant="outline" className="text-xs">
                {predictedScore >= 80
                  ? "🌟 Excellent"
                  : predictedScore >= 60
                    ? "📈 Good"
                    : "⚠️ Improve"}
              </Badge>
            </div>
          </motion.div>
        )}

        {/* Weekly Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-4"
          data-ocid="analytics.card"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -translate-y-8 translate-x-8" />
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">📊</span>
            <div>
              <p className="font-semibold font-display text-sm">
                Weekly Summary
              </p>
              <p className="text-xs text-muted-foreground">
                Week of {weekStats.dateRange}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-background/40 rounded-xl p-2.5">
              <p className="text-lg font-bold font-mono gradient-text">
                {weekStats.totalHours}h
              </p>
              <p className="text-xs text-muted-foreground">Hours studied</p>
            </div>
            <div className="bg-background/40 rounded-xl p-2.5">
              <p className="text-lg font-bold font-mono text-chart-3">
                {weekStats.sessions}
              </p>
              <p className="text-xs text-muted-foreground">Sessions logged</p>
            </div>
            <div className="bg-background/40 rounded-xl p-2.5">
              <p className="text-lg font-bold font-mono text-chart-4">
                {weeklyXP} XP
              </p>
              <p className="text-xs text-muted-foreground">XP earned</p>
            </div>
            <div className="bg-background/40 rounded-xl p-2.5">
              <p className="text-lg font-bold font-mono text-accent">
                {weekStats.avgFocus}%
              </p>
              <p className="text-xs text-muted-foreground">Avg focus</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-chart-5 text-sm">🔥</span>
            <span className="text-xs text-muted-foreground">
              {streak} day streak
            </span>
          </div>
        </motion.div>

        {/* Study Hours Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <Brain size={16} className="text-primary" />
            <h2 className="font-semibold font-display text-sm">
              Study Hours — Last 7 Days
            </h2>
          </div>
          {isLoading ? (
            <Skeleton className="h-48 rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="oklch(0.25 0.04 285)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{
                    fill: "oklch(0.60 0.05 285)",
                    fontSize: 11,
                    fontFamily: "Outfit",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fill: "oklch(0.60 0.05 285)",
                    fontSize: 11,
                    fontFamily: "Outfit",
                  }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, Math.max(maxHours + 1, 4)]}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "oklch(0.62 0.26 290 / 0.1)" }}
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={
                        entry.hours >= 4
                          ? "oklch(0.72 0.2 150)"
                          : entry.hours >= 2
                            ? "oklch(0.62 0.26 290)"
                            : entry.hours > 0
                              ? "oklch(0.78 0.2 75)"
                              : "oklch(0.25 0.04 285)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Achievements & XP */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass rounded-2xl p-4"
          data-ocid="analytics.panel"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy size={16} className="text-chart-4" />
              <h2 className="font-semibold font-display text-sm">
                My Achievements
              </h2>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <Star size={12} className="text-primary" />
              <span className="font-mono font-bold text-primary">
                {totalXP} XP
              </span>
              <span className="text-muted-foreground">
                · Lv.{xpLevel.level} {xpLevel.title}
              </span>
            </div>
          </div>

          {/* XP Progress */}
          <div className="mb-4">
            <Progress
              value={Math.min(
                ((totalXP - xpLevel.currentLevelMinXP) /
                  (xpLevel.nextLevelXP - xpLevel.currentLevelMinXP)) *
                  100,
                100,
              )}
              className="h-2"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>{xpLevel.title}</span>
              <span>{xpLevel.nextLevelXP} XP next level</span>
            </div>
          </div>

          {/* XP History */}
          {xpHistory.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">
                Recent XP history
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto scrollbar-thin">
                {xpHistory.slice(0, 8).map((entry, i) => (
                  <div
                    key={`${entry.date}-${i}`}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-muted-foreground truncate">
                      {entry.reason}
                    </span>
                    <span className="font-mono font-bold text-primary ml-2 shrink-0">
                      +{entry.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Badges */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl p-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <Award size={16} className="text-primary" />
            <h2 className="font-semibold font-display text-sm">Badges</h2>
            <span className="text-xs text-muted-foreground ml-auto">
              {unlockedBadges.length}/{ALL_BADGES.length} earned
            </span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {ALL_BADGES.map((badge) => {
              const earned = unlockedBadges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                    earned
                      ? "bg-primary/10 border border-primary/20"
                      : "opacity-40"
                  }`}
                  title={badge.description}
                >
                  <span className="text-2xl">{badge.icon}</span>
                  <span className="text-[9px] text-center font-medium leading-tight">
                    {badge.title}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Subject Performance */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Target size={16} className="text-primary" />
            <h2 className="font-semibold font-display">Subject Performance</h2>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : subjects.length === 0 ? (
            <div
              className="glass rounded-2xl p-6 text-center"
              data-ocid="analytics.empty_state"
            >
              <p className="text-muted-foreground text-sm">
                Add subjects to see performance analytics
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {subjects.map((subject, idx) => {
                const subjectLogs = allLogs.filter(
                  (l) => l.subjectId === subject.name,
                );
                const avgCompletion =
                  subjectLogs.length > 0
                    ? Math.round(
                        subjectLogs.reduce(
                          (s, l) => s + Number(l.completionPercent),
                          0,
                        ) / subjectLogs.length,
                      )
                    : 0;
                const strength = Math.round(
                  ((10 - Number(subject.weaknessScore)) / 10) * 100,
                );

                return (
                  <motion.div
                    key={subject.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="glass rounded-xl p-4"
                    data-ocid={`analytics.item.${idx + 1}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold font-display text-sm">
                        {subject.name}
                      </p>
                      <div className="flex gap-2">
                        <Badge
                          variant={
                            Number(subject.difficulty) >= 7
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          D{Number(subject.difficulty)}/10
                        </Badge>
                        <Badge
                          variant={
                            Number(subject.weaknessScore) >= 7
                              ? "destructive"
                              : "outline"
                          }
                          className="text-xs"
                        >
                          W{Number(subject.weaknessScore)}/10
                        </Badge>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Strength</span>
                        <span className="font-mono">{strength}%</span>
                      </div>
                      <Progress value={strength} className="h-2" />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Avg Completion</span>
                        <span className="font-mono">{avgCompletion}%</span>
                      </div>
                      <Progress value={avgCompletion} className="h-1.5" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Stats summary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-4"
        >
          <h3 className="font-semibold font-display text-sm mb-3 flex items-center gap-2">
            <Target size={14} className="text-chart-2" />
            All-Time Stats
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-primary/10 rounded-xl p-3">
              <p className="text-lg font-bold font-mono gradient-text">
                {Math.round(totalHours * 10) / 10}h
              </p>
              <p className="text-xs text-muted-foreground">Total hours</p>
            </div>
            <div className="bg-chart-4/10 rounded-xl p-3">
              <p className="text-lg font-bold font-mono text-chart-4">
                {allLogs.length}
              </p>
              <p className="text-xs text-muted-foreground">Sessions logged</p>
            </div>
            <div className="bg-chart-5/10 rounded-xl p-3">
              <p className="text-lg font-bold font-mono text-chart-5">
                {streak}
              </p>
              <p className="text-xs text-muted-foreground">Current streak</p>
            </div>
            <div className="bg-chart-3/10 rounded-xl p-3">
              <p className="text-lg font-bold font-mono text-chart-3">
                {predictedScore}%
              </p>
              <p className="text-xs text-muted-foreground">Predicted score</p>
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="text-center text-xs text-muted-foreground/50 py-2">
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
