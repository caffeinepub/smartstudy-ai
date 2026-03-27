import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  CalendarRange,
  ChevronRight,
  ClipboardList,
  Download,
  Moon,
  RefreshCcw,
  Sun,
  Timer,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useLogDailyStudy,
  useSubjects,
  useUserProfile,
} from "../hooks/useLocalStore";
import { getAllLogs } from "../utils/localStore";
import { getTheme, toggleTheme } from "../utils/themeStore";
import LogProgressTab from "./LogProgressTab";
import PomodoroSessionModal from "./PomodoroSessionModal";
import PomodoroTimer from "./PomodoroTimer";
import RevisionSchedule from "./RevisionSchedule";
import SubjectsTab from "./SubjectsTab";

type SubScreen = null | "subjects" | "log" | "pomodoro" | "revision";

const MORE_ITEMS = [
  {
    id: "subjects" as const,
    label: "Subjects",
    desc: "Add and manage your subjects",
    icon: BookOpen,
    color: "text-primary",
    bg: "bg-primary/10",
    emoji: "📚",
  },
  {
    id: "log" as const,
    label: "Log Progress",
    desc: "Record today's study session",
    icon: ClipboardList,
    color: "text-accent",
    bg: "bg-accent/10",
    emoji: "📝",
  },
  {
    id: "pomodoro" as const,
    label: "Pomodoro Timer",
    desc: "Focus with timed study sessions",
    icon: Timer,
    color: "text-chart-4",
    bg: "bg-chart-4/10",
    emoji: "⏱️",
  },
  {
    id: "revision" as const,
    label: "Revision Schedule",
    desc: "Spaced repetition planner",
    icon: CalendarRange,
    color: "text-chart-3",
    bg: "bg-chart-3/10",
    emoji: "🗓️",
  },
];

function generatePrintPage(
  studentName: string,
  subjects: Array<{
    name: string;
    difficulty: bigint;
    dailyAllocatedHours: bigint;
  }>,
  allLogs: Array<{
    subjectId: string;
    actualHours: bigint;
    completionPercent: bigint;
    date: bigint;
  }>,
  focusScore: number,
  streak: number,
  predictedScore: number,
): string {
  const totalHours = allLogs.reduce(
    (s, l) => s + Number(l.actualHours) / 100,
    0,
  );
  const recentLogs = allLogs
    .slice(-30)
    .reverse()
    .map((l) => {
      const d = new Date(Number(l.date) / 1_000_000);
      return `<tr>
        <td>${d.toLocaleDateString()}</td>
        <td>${l.subjectId}</td>
        <td>${Math.round((Number(l.actualHours) / 100) * 10) / 10}h</td>
        <td>${Number(l.completionPercent)}%</td>
      </tr>`;
    })
    .join("");

  const subjectRows = subjects
    .map(
      (s) =>
        `<tr><td>${s.name}</td><td>${Number(s.difficulty)}/10</td><td>${Number(s.dailyAllocatedHours)}h/day</td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>SmartStudy AI — ${studentName}'s Report</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; max-width: 800px; margin: 40px auto; color: #1a1a2e; padding: 20px; }
    h1 { color: #7c3aed; font-size: 28px; margin-bottom: 4px; }
    h2 { color: #5b21b6; font-size: 18px; margin: 24px 0 12px; border-bottom: 2px solid #ede9fe; padding-bottom: 6px; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 20px 0; }
    .stat { background: #f5f3ff; border-radius: 12px; padding: 16px; text-align: center; }
    .stat-value { font-size: 28px; font-weight: bold; color: #7c3aed; }
    .stat-label { font-size: 12px; color: #6b7280; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #ede9fe; color: #5b21b6; padding: 10px; text-align: left; }
    td { padding: 8px 10px; border-bottom: 1px solid #f3f4f6; }
    .generated { color: #9ca3af; font-size: 12px; margin-top: 40px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>🧠 SmartStudy AI Report</h1>
  <p>Student: <strong>${studentName}</strong> | Generated: ${new Date().toLocaleDateString()}</p>

  <div class="stats">
    <div class="stat"><div class="stat-value">${Math.round(totalHours)}h</div><div class="stat-label">Total Hours</div></div>
    <div class="stat"><div class="stat-value">${streak}</div><div class="stat-label">Day Streak</div></div>
    <div class="stat"><div class="stat-value">${focusScore}%</div><div class="stat-label">Focus Score</div></div>
    <div class="stat"><div class="stat-value">${predictedScore}%</div><div class="stat-label">Predicted Score</div></div>
  </div>

  <h2>📚 Subjects</h2>
  <table>
    <tr><th>Subject</th><th>Difficulty</th><th>Daily Hours</th></tr>
    ${subjectRows}
  </table>

  <h2>📝 Recent Progress (Last 30 Sessions)</h2>
  <table>
    <tr><th>Date</th><th>Subject</th><th>Hours</th><th>Completion</th></tr>
    ${recentLogs}
  </table>

  <p class="generated">Generated by SmartStudy AI — caffeine.ai</p>
  <script>window.print();<\/script>
</body>
</html>`;
}

export default function MoreScreen() {
  const [subScreen, setSubScreen] = useState<SubScreen>(null);
  const [pomodoroSession, setPomodoroSession] = useState<{
    open: boolean;
    durationMinutes: number;
  }>({ open: false, durationMinutes: 25 });
  const [theme, setThemeState] = useState(() => getTheme());

  const { data: subjects = [] } = useSubjects();
  const { data: profile } = useUserProfile();
  const { mutateAsync: logStudy } = useLogDailyStudy();

  function handleWorkSessionComplete(durationMinutes: number) {
    if (subjects.length === 0) {
      toast.info("Add subjects to auto-log sessions 📚");
      return;
    }
    setPomodoroSession({ open: true, durationMinutes });
  }

  async function handleLogSession(
    subjectId: string,
    actualHours: number,
    completionPct: number,
  ) {
    const actualHoursCenti = BigInt(Math.round(actualHours * 100));
    await logStudy({
      subjectId,
      log: {
        subjectId,
        date: BigInt(Date.now() * 1_000_000),
        plannedHours: actualHoursCenti,
        actualHours: actualHoursCenti,
        completionPercent: BigInt(completionPct),
      },
    });
    setPomodoroSession({ open: false, durationMinutes: 25 });
    toast.success("Session logged! Keep it up 🔥");
  }

  function handleExportPDF() {
    const allLogs = getAllLogs();
    const focusScore = 72;
    const streak = profile ? Number(profile.streakCount) : 0;
    const predictedScore = 75;
    const studentName = "Student";
    const html = generatePrintPage(
      studentName,
      subjects,
      allLogs,
      focusScore,
      streak,
      predictedScore,
    );
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  }

  function handleToggleTheme() {
    const next = toggleTheme();
    setThemeState(next);
  }

  function handleRetakeOnboarding() {
    localStorage.removeItem("smartstudy_onboarding_complete");
    localStorage.removeItem("ss_profile");
    window.location.reload();
  }

  if (subScreen) {
    return (
      <>
        <div className="min-h-screen">
          <header className="glass border-b border-border/50 px-4 py-3 sticky top-0 z-20">
            <div className="max-w-md mx-auto flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSubScreen(null)}
                className="shrink-0"
                data-ocid="more.close_button"
              >
                <ArrowLeft size={18} />
              </Button>
              <h1 className="font-bold font-display">
                {MORE_ITEMS.find((i) => i.id === subScreen)?.label}
              </h1>
            </div>
          </header>
          <div className="max-w-md mx-auto">
            {subScreen === "subjects" && <SubjectsTab />}
            {subScreen === "log" && <LogProgressTab />}
            {subScreen === "pomodoro" && (
              <PomodoroTimer
                onWorkSessionComplete={handleWorkSessionComplete}
              />
            )}
            {subScreen === "revision" && <RevisionSchedule />}
          </div>
        </div>
        <PomodoroSessionModal
          open={pomodoroSession.open}
          durationMinutes={pomodoroSession.durationMinutes}
          onClose={() => setPomodoroSession((s) => ({ ...s, open: false }))}
          onLog={handleLogSession}
        />
      </>
    );
  }

  return (
    <>
      <div className="min-h-screen">
        {/* Header */}
        <header className="glass border-b border-border/50 px-4 py-3 sticky top-0 z-20">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <h1 className="font-bold font-display">Tools & Settings</h1>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="Toggle theme"
              data-ocid="more.toggle"
            >
              {theme === "dark" ? (
                <Sun size={14} className="text-chart-4" />
              ) : (
                <Moon size={14} className="text-primary" />
              )}
            </button>
          </div>
        </header>

        <div className="max-w-md mx-auto px-4 py-5 space-y-3">
          {/* Study tools */}
          {MORE_ITEMS.map((item, idx) => (
            <motion.button
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.3 }}
              onClick={() => setSubScreen(item.id)}
              className="w-full glass rounded-2xl p-4 flex items-center gap-4 text-left hover:border-primary/40 transition-all card-hover"
              data-ocid={`more.${item.id}.button`}
            >
              <div
                className={`w-12 h-12 rounded-xl ${item.bg} flex items-center justify-center text-xl shrink-0`}
              >
                {item.emoji}
              </div>
              <div className="flex-1">
                <p className={`font-semibold font-display ${item.color}`}>
                  {item.label}
                </p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <ChevronRight
                size={18}
                className="text-muted-foreground shrink-0"
              />
            </motion.button>
          ))}

          {/* Settings section */}
          <div className="pt-2">
            <p className="text-xs text-muted-foreground uppercase tracking-widest mb-3 px-1">
              Settings
            </p>
            <div className="space-y-2">
              {/* Export PDF */}
              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                onClick={handleExportPDF}
                className="w-full glass rounded-2xl p-4 flex items-center gap-4 text-left hover:border-primary/40 transition-all card-hover"
                data-ocid="more.export.button"
              >
                <div className="w-12 h-12 rounded-xl bg-chart-3/10 flex items-center justify-center text-xl shrink-0">
                  <Download size={20} className="text-chart-3" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold font-display text-chart-3">
                    Export as PDF
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Download your study report
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-muted-foreground shrink-0"
                />
              </motion.button>

              {/* Retake onboarding */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <motion.button
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.48 }}
                    className="w-full glass rounded-2xl p-4 flex items-center gap-4 text-left hover:border-primary/40 transition-all card-hover"
                    data-ocid="more.retake.open_modal_button"
                  >
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-xl shrink-0">
                      <RefreshCcw size={20} className="text-accent" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold font-display text-accent">
                        Retake Learning Style Quiz
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Update your learning preferences
                      </p>
                    </div>
                    <ChevronRight
                      size={18}
                      className="text-muted-foreground shrink-0"
                    />
                  </motion.button>
                </AlertDialogTrigger>
                <AlertDialogContent data-ocid="more.retake.dialog">
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Retake Learning Style Quiz?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This will reset your learning style preferences and show
                      the onboarding quiz again. Your subjects, logs, and
                      progress will not be deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-ocid="more.retake.cancel_button">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleRetakeOnboarding}
                      data-ocid="more.retake.confirm_button"
                    >
                      Yes, Retake Quiz
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Footer */}
          <footer className="text-center text-xs text-muted-foreground/50 py-6">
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
      <PomodoroSessionModal
        open={pomodoroSession.open}
        durationMinutes={pomodoroSession.durationMinutes}
        onClose={() => setPomodoroSession((s) => ({ ...s, open: false }))}
        onLog={handleLogSession}
      />
    </>
  );
}
