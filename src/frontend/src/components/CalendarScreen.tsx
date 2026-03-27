import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { DailyLog, StudySession } from "../backend";
import { useAllLogs, useStudySessions } from "../hooks/useQueries";
import { getCalendarDayColor } from "../utils/studyUtils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatSessionType(type: string) {
  switch (type) {
    case "study":
      return "📖 Initial Study";
    case "quickRevision":
      return "🔄 Quick Revision";
    case "deepRevision":
      return "📚 Deep Revision";
    case "mockTest":
      return "✏️ Mock Test";
    default:
      return type;
  }
}

// ─── Day Detail ───────────────────────────────────────────────────────────────

interface DayDetailProps {
  date: Date;
  logs: DailyLog[];
  sessions: StudySession[];
  onClose: () => void;
}

function DayDetail({ date, logs, sessions, onClose }: DayDetailProps) {
  const dayLogs = logs.filter((l) => {
    const d = new Date(Number(l.date) / 1_000_000);
    return (
      d.getFullYear() === date.getFullYear() &&
      d.getMonth() === date.getMonth() &&
      d.getDate() === date.getDate()
    );
  });

  const daySessions = sessions.filter((s) => {
    const d = new Date(Number(s.date) / 1_000_000);
    return (
      d.getFullYear() === date.getFullYear() &&
      d.getMonth() === date.getMonth() &&
      d.getDate() === date.getDate()
    );
  });

  const totalHours = dayLogs.reduce((s, l) => s + Number(l.actualHours), 0);
  const avgCompletion =
    dayLogs.length > 0
      ? Math.round(
          dayLogs.reduce((s, l) => s + Number(l.completionPercent), 0) /
            dayLogs.length,
        )
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="glass rounded-2xl p-4 border border-primary/20"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold font-display">
          {date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground text-xs px-2 py-1 rounded-lg hover:bg-muted/50"
        >
          ✕
        </button>
      </div>

      {dayLogs.length === 0 && daySessions.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No study activity on this day
        </p>
      ) : (
        <div className="space-y-3">
          {dayLogs.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Study Logs
              </p>
              <div className="space-y-2">
                {dayLogs.map((log) => (
                  <div
                    key={`${log.subjectId}-${String(log.date)}`}
                    className="bg-muted/30 rounded-xl p-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{log.subjectId}</p>
                      <Badge variant="outline" className="text-xs">
                        {Number(log.actualHours)}h
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span>Completion: {Number(log.completionPercent)}%</span>
                      {log.mockTestScore !== undefined && (
                        <span>Test: {Number(log.mockTestScore)}%</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {daySessions.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Sessions
              </p>
              <div className="space-y-2">
                {daySessions.map((session) => (
                  <div
                    key={`${session.subjectId}-${session.sessionType}-${String(session.date)}`}
                    className="bg-muted/30 rounded-xl p-3 text-sm flex items-center justify-between"
                  >
                    <p>{formatSessionType(session.sessionType)}</p>
                    <Badge
                      variant={session.completed ? "default" : "outline"}
                      className="text-xs"
                    >
                      {session.completed ? "Done" : "Pending"}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="bg-primary/10 rounded-xl p-2 text-center">
              <p className="text-primary font-bold font-mono">{totalHours}h</p>
              <p className="text-xs text-muted-foreground">Total hours</p>
            </div>
            <div className="bg-chart-3/10 rounded-xl p-2 text-center">
              <p className="text-chart-3 font-bold font-mono">
                {avgCompletion}%
              </p>
              <p className="text-xs text-muted-foreground">Avg completion</p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const { data: allLogs = [], isLoading: logsLoading } = useAllLogs();
  const { data: sessions = [], isLoading: sessionsLoading } =
    useStudySessions();

  const isLoading = logsLoading || sessionsLoading;

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const monthName = new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  function prevMonth() {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
    setSelectedDate(null);
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
    setSelectedDate(null);
  }

  const colorMap: Record<string, string> = {
    green: "bg-chart-3/80 border-chart-3",
    yellow: "bg-chart-4/80 border-chart-4",
    red: "bg-destructive/70 border-destructive",
    gray: "bg-muted/30 border-transparent",
  };

  const textColorMap: Record<string, string> = {
    green: "text-background",
    yellow: "text-background",
    red: "text-background",
    gray: "text-muted-foreground",
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass border-b border-border/50 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center gap-2">
          <CalendarDays size={18} className="text-primary" />
          <h1 className="font-bold font-display">Study Calendar</h1>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-5 space-y-4">
        {/* Month Navigator */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="w-9 h-9 rounded-xl border border-border/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <h2 className="font-semibold font-display text-lg">{monthName}</h2>
          <button
            type="button"
            onClick={nextMonth}
            className="w-9 h-9 rounded-xl border border-border/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Day Labels */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="text-center text-xs text-muted-foreground py-1 font-medium"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        {isLoading ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : (
          <motion.div
            key={`${year}-${month}`}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-7 gap-1"
          >
            {/* Empty cells for first week */}
            {Array.from({ length: firstDay }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-position calendar spacers
              <div key={`empty-${i}`} />
            ))}

            {/* Day cells */}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const date = new Date(year, month, dayNum);
              const isFuture = date > today;
              const isToday =
                date.getDate() === today.getDate() &&
                date.getMonth() === today.getMonth() &&
                date.getFullYear() === today.getFullYear();

              const colorKey = isFuture
                ? "gray"
                : getCalendarDayColor(allLogs, date);
              const isSelected =
                selectedDate?.getDate() === dayNum &&
                selectedDate?.getMonth() === month &&
                selectedDate?.getFullYear() === year;

              return (
                <button
                  type="button"
                  key={dayNum}
                  onClick={() => setSelectedDate(isSelected ? null : date)}
                  className={`
                    aspect-square rounded-xl border text-sm font-medium transition-all
                    flex items-center justify-center
                    ${colorMap[colorKey]}
                    ${textColorMap[colorKey]}
                    ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}
                    ${isSelected ? "scale-110 shadow-glow" : "hover:scale-105"}
                    ${isFuture ? "opacity-40 cursor-default" : "cursor-pointer"}
                  `}
                >
                  {dayNum}
                </button>
              );
            })}
          </motion.div>
        )}

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-chart-3/80 inline-block" />
            ≥80% done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-chart-4/80 inline-block" />
            40-79%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-destructive/70 inline-block" />
            &lt;40%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-muted/30 border border-muted inline-block" />
            No data
          </span>
        </div>

        {/* Day Detail Panel */}
        <AnimatePresence>
          {selectedDate && (
            <DayDetail
              date={selectedDate}
              logs={allLogs}
              sessions={sessions}
              onClose={() => setSelectedDate(null)}
            />
          )}
        </AnimatePresence>

        {/* Upcoming Sessions */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-primary" />
            <h2 className="font-semibold font-display">Upcoming Sessions</h2>
          </div>
          {sessionsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : sessions.filter((s) => !s.completed).length === 0 ? (
            <div className="glass rounded-2xl p-4 text-center text-sm text-muted-foreground">
              No upcoming sessions. Add subjects in the More tab!
            </div>
          ) : (
            <div className="space-y-2">
              {sessions
                .filter((s) => !s.completed)
                .slice(0, 5)
                .map((session, i) => {
                  const date = new Date(Number(session.date) / 1_000_000);
                  return (
                    <motion.div
                      key={`${session.subjectId}-${session.sessionType}-${String(session.date)}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="glass rounded-xl p-3 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-sm">
                        {session.sessionType === "mockTest"
                          ? "✏️"
                          : session.sessionType === "deepRevision"
                            ? "📚"
                            : session.sessionType === "quickRevision"
                              ? "🔄"
                              : "📖"}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {session.subjectId}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatSessionType(session.sessionType)} ·{" "}
                          {date.toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        Pending
                      </Badge>
                    </motion.div>
                  );
                })}
            </div>
          )}
        </div>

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
