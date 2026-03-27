import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { StudySessionType } from "../backend";
import type { Subject } from "../backend";
import {
  useAddStudySession,
  useStudySessions,
  useSubjects,
} from "../hooks/useLocalStore";

// ─── Revision events based on spaced repetition ──────────────────────────────

interface RevisionEvent {
  dayOffset: number;
  label: string;
  type: StudySessionType;
  emoji: string;
  desc: string;
  color: string;
}

const REVISION_EVENTS: RevisionEvent[] = [
  {
    dayOffset: 0,
    label: "Initial Study",
    type: StudySessionType.study,
    emoji: "📖",
    desc: "First time learning the material",
    color: "text-primary",
  },
  {
    dayOffset: 3,
    label: "Quick Revision",
    type: StudySessionType.quickRevision,
    emoji: "🔄",
    desc: "30-min review of key concepts",
    color: "text-chart-2",
  },
  {
    dayOffset: 7,
    label: "Deep Revision",
    type: StudySessionType.deepRevision,
    emoji: "📚",
    desc: "Thorough review of hard topics",
    color: "text-chart-3",
  },
  {
    dayOffset: 15,
    label: "Mock Test",
    type: StudySessionType.mockTest,
    emoji: "✏️",
    desc: "Simulate exam conditions",
    color: "text-chart-4",
  },
];

// ─── Subject Revision Card ─────────────────────────────────────────────────

interface SubjectRevisionCardProps {
  subject: Subject;
  sessions: Array<{
    sessionType: string;
    subjectId: string;
    completed: boolean;
    date: bigint;
  }>;
  onMarkComplete: (
    subjectId: string,
    type: StudySessionType,
    dayOffset: number,
  ) => Promise<void>;
  isLoading: boolean;
}

function SubjectRevisionCard({
  subject,
  sessions,
  onMarkComplete,
  isLoading,
}: SubjectRevisionCardProps) {
  const [expanded, setExpanded] = useState(true);

  const subjectSessions = sessions.filter((s) => s.subjectId === subject.name);
  const completedCount = subjectSessions.filter((s) => s.completed).length;

  function isCompleted(type: StudySessionType) {
    return subjectSessions.some((s) => s.sessionType === type && s.completed);
  }

  function getEventDate(dayOffset: number) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function isOverdue(dayOffset: number) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d < new Date() && dayOffset > 0;
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <CalendarRange size={16} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold font-display truncate">{subject.name}</p>
          <p className="text-xs text-muted-foreground">
            {completedCount}/{REVISION_EVENTS.length} events completed
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex gap-0.5">
            {REVISION_EVENTS.map((ev) => (
              <div
                key={ev.dayOffset}
                className={`w-2 h-2 rounded-full ${
                  isCompleted(ev.type) ? "bg-chart-3" : "bg-muted/50"
                }`}
              />
            ))}
          </div>
          {expanded ? (
            <ChevronUp size={16} className="text-muted-foreground" />
          ) : (
            <ChevronDown size={16} className="text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Events */}
      {expanded && (
        <div className="px-4 pb-4 space-y-2">
          {REVISION_EVENTS.map((ev, idx) => {
            const done = isCompleted(ev.type);
            const overdue = !done && isOverdue(ev.dayOffset);

            return (
              <motion.div
                key={ev.dayOffset}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  done
                    ? "border-chart-3/30 bg-chart-3/5"
                    : overdue
                      ? "border-destructive/30 bg-destructive/5"
                      : "border-border/40 bg-muted/10"
                }`}
              >
                <div className="text-xl shrink-0">{ev.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-sm font-medium ${ev.color}`}>
                      {ev.label}
                    </p>
                    <Badge variant="outline" className="text-xs">
                      Day +{ev.dayOffset} · {getEventDate(ev.dayOffset)}
                    </Badge>
                    {overdue && (
                      <Badge variant="destructive" className="text-xs">
                        Overdue
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{ev.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    !done && onMarkComplete(subject.name, ev.type, ev.dayOffset)
                  }
                  disabled={done || isLoading}
                  className={`shrink-0 transition-colors ${
                    done
                      ? "text-chart-3 cursor-default"
                      : "text-muted-foreground hover:text-primary"
                  }`}
                  title={done ? "Completed" : "Mark complete"}
                >
                  {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function RevisionSchedule() {
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: sessions = [], isLoading: sessionsLoading } =
    useStudySessions();
  const { mutateAsync: addSession } = useAddStudySession();

  const isLoading = subjectsLoading || sessionsLoading;

  async function handleMarkComplete(
    subjectId: string,
    type: StudySessionType,
    dayOffset: number,
  ) {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    const dateNs = BigInt(date.getTime()) * 1_000_000n;

    try {
      await addSession({
        subjectId,
        sessionType: type,
        date: dateNs,
        completed: true,
      });
      toast.success("Session marked complete! ✅");
    } catch {
      toast.error("Failed to mark session");
    }
  }

  return (
    <div className="px-4 py-5 space-y-5">
      {/* Algorithm explanation */}
      <div className="glass rounded-2xl p-4">
        <p className="font-semibold font-display text-sm mb-2 flex items-center gap-2">
          🧠 Spaced Repetition Algorithm
        </p>
        <p className="text-xs text-muted-foreground mb-3">
          Based on the Ebbinghaus forgetting curve. Each review at the right
          interval strengthens memory retention.
        </p>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          {REVISION_EVENTS.map((ev) => (
            <div key={ev.dayOffset} className="bg-muted/30 rounded-lg p-2">
              <p className="text-lg mb-1">{ev.emoji}</p>
              <p className="font-semibold">
                Day {ev.dayOffset === 0 ? "1" : `+${ev.dayOffset}`}
              </p>
              <p className="text-muted-foreground">{ev.label.split(" ")[0]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Subject schedules */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="glass rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3">🗓️</div>
          <p className="font-semibold font-display">No subjects added</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add subjects to see your revision schedule
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {subjects.map((subject) => (
            <SubjectRevisionCard
              key={subject.name}
              subject={subject}
              sessions={sessions}
              onMarkComplete={handleMarkComplete}
              isLoading={false}
            />
          ))}
        </div>
      )}

      {/* Smart revision tips */}
      <div className="glass rounded-2xl p-4 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Science-Backed Tips
        </p>
        {[
          {
            id: "recall",
            text: "Active recall beats re-reading by 3× for retention",
          },
          {
            id: "test-first",
            text: "Test yourself before reviewing — even if you fail",
          },
          {
            id: "environment",
            text: "Study in the same environment you'll be tested in",
          },
          { id: "sleep", text: "Sleep after studying to consolidate memory" },
        ].map((tip) => (
          <p
            key={tip.id}
            className="text-xs text-muted-foreground flex items-start gap-2"
          >
            <span className="text-primary mt-0.5 shrink-0">•</span>
            {tip.text}
          </p>
        ))}
      </div>
    </div>
  );
}
