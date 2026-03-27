import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, ClipboardList, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useLogDailyStudy, useSubjects } from "../hooks/useLocalStore";
import { ALL_BADGES, checkAndUnlockBadges } from "../utils/badges";
import { getSubjects, saveSubject } from "../utils/localStore";
import { addSessionNote } from "../utils/sessionNotes";
import { XP_VALUES, addXP } from "../utils/xpSystem";

function checkDifficultyAdjustment(subjectName: string): void {
  try {
    const raw = localStorage.getItem("ss_logs");
    if (!raw) return;
    const allLogsMap = JSON.parse(raw) as Record<
      string,
      Array<{ mockTestScore?: string }>
    >;
    const subjectLogs = (allLogsMap[subjectName] ?? []).filter(
      (l) => l.mockTestScore !== undefined,
    );
    if (subjectLogs.length < 2) return;
    const last2 = subjectLogs.slice(-2);
    const bothGood = last2.every((l) => Number(l.mockTestScore) >= 80);
    if (!bothGood) return;

    const subjects = getSubjects();
    const subject = subjects.find((s) => s.name === subjectName);
    if (!subject) return;
    const diff = Number(subject.difficulty);
    if (diff <= 1) return;
    const newDiff = Math.max(1, diff - 3);
    if (newDiff >= diff) return;
    saveSubject({ ...subject, difficulty: BigInt(newDiff) });
    window.dispatchEvent(new CustomEvent("ss_store_subjects"));
    toast.success(
      `🎉 Great progress! ${subjectName} difficulty reduced to ${newDiff}/10`,
    );
  } catch {
    // ignore
  }
}

export default function LogProgressTab() {
  const { data: subjects = [], isLoading } = useSubjects();
  const { mutateAsync: logStudy, isPending } = useLogDailyStudy();

  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [actualHours, setActualHours] = useState(2);
  const [completionPct, setCompletionPct] = useState(50);
  const [mockTestScore, setMockTestScore] = useState<string>("");
  const [sessionNote, setSessionNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSubject) {
      toast.error("Please select a subject");
      return;
    }

    const now = BigInt(Date.now()) * 1_000_000n;
    const subject = subjects.find((s) => s.name === selectedSubject);
    const plannedHours = subject
      ? Number(subject.dailyAllocatedHours)
      : actualHours;

    try {
      await logStudy({
        subjectId: selectedSubject,
        log: {
          subjectId: selectedSubject,
          date: now,
          plannedHours: BigInt(Math.round(plannedHours)),
          actualHours: BigInt(Math.round(actualHours)),
          completionPercent: BigInt(completionPct),
          mockTestScore: mockTestScore
            ? BigInt(Number.parseInt(mockTestScore))
            : undefined,
        },
      });

      // Save session note if provided
      if (sessionNote.trim()) {
        addSessionNote(selectedSubject, sessionNote);
      }

      // XP + badges
      addXP("Logged study session", XP_VALUES.LOG_SESSION);
      const newBadges = checkAndUnlockBadges();
      for (const badgeId of newBadges) {
        const badge = ALL_BADGES.find((b) => b.id === badgeId);
        if (badge)
          toast.success(`${badge.icon} Badge unlocked: ${badge.title}!`);
      }

      // Dynamic difficulty check
      checkDifficultyAdjustment(selectedSubject);

      toast.success("Progress logged successfully! +20 XP 🎉");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
      setSelectedSubject("");
      setActualHours(2);
      setCompletionPct(50);
      setMockTestScore("");
      setSessionNote("");
    } catch {
      toast.error("Failed to log progress");
    }
  }

  if (isLoading) {
    return (
      <div className="px-4 py-5 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  if (subjects.length === 0) {
    return (
      <div className="px-4 py-5">
        <div className="glass rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3">📝</div>
          <p className="font-semibold font-display">No subjects to log</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add subjects first in the Subjects tab
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-5 space-y-6"
      >
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-accent/20 flex items-center justify-center">
            <ClipboardList size={16} className="text-accent" />
          </div>
          <div>
            <p className="font-semibold font-display">Log Today's Study</p>
            <p className="text-xs text-muted-foreground">
              Record what you studied
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Subject Selector */}
          <div className="space-y-2">
            <Label>Subject</Label>
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="bg-card/50" data-ocid="log.select">
                <SelectValue placeholder="Select a subject..." />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((s) => (
                  <SelectItem key={s.name} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Actual Hours */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Hours Studied Today</Label>
              <span className="text-sm font-mono font-bold text-primary">
                {actualHours}h
              </span>
            </div>
            <Slider
              value={[actualHours]}
              onValueChange={([v]) => setActualHours(v)}
              min={0.5}
              max={12}
              step={0.5}
              className="py-1"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0.5h</span>
              <span>12h</span>
            </div>
          </div>

          {/* Completion % */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Completion %</Label>
              <span
                className={`text-sm font-mono font-bold ${
                  completionPct >= 80
                    ? "text-chart-3"
                    : completionPct >= 40
                      ? "text-chart-4"
                      : "text-destructive"
                }`}
              >
                {completionPct}%
              </span>
            </div>
            <Slider
              value={[completionPct]}
              onValueChange={([v]) => setCompletionPct(v)}
              min={0}
              max={100}
              step={5}
              className="py-1"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Mock Test Score (optional) */}
          <div className="space-y-2">
            <Label htmlFor="test-score">
              Mock Test Score{" "}
              <span className="text-muted-foreground">(optional)</span>
            </Label>
            <div className="relative">
              <Input
                id="test-score"
                type="number"
                value={mockTestScore}
                onChange={(e) => setMockTestScore(e.target.value)}
                placeholder="0 – 100"
                min={0}
                max={100}
                className="bg-card/50 pr-8"
                data-ocid="log.input"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                %
              </span>
            </div>
          </div>

          {/* Session Notes */}
          <div className="space-y-2">
            <Label htmlFor="session-note">
              Session Notes{" "}
              <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="session-note"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              placeholder="What did you study? Any key insights or confusions?"
              className="bg-card/50 text-sm resize-none"
              rows={2}
              data-ocid="log.textarea"
            />
          </div>

          {/* Summary preview */}
          {selectedSubject && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 space-y-1 text-sm">
              <p className="font-medium text-primary">Summary Preview</p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="text-center">
                  <p className="font-mono font-bold">{actualHours}h</p>
                  <p className="text-muted-foreground">Studied</p>
                </div>
                <div className="text-center">
                  <p className="font-mono font-bold">{completionPct}%</p>
                  <p className="text-muted-foreground">Done</p>
                </div>
                <div className="text-center">
                  <p className="font-mono font-bold">{mockTestScore || "—"}%</p>
                  <p className="text-muted-foreground">Test</p>
                </div>
              </div>
            </div>
          )}

          <Button
            type="submit"
            className="w-full glow-purple font-semibold py-5"
            disabled={isPending || !selectedSubject}
            data-ocid="log.submit_button"
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin mr-2" />
            ) : submitted ? (
              <CheckCircle2 size={16} className="mr-2 text-chart-3" />
            ) : null}
            {isPending
              ? "Saving..."
              : submitted
                ? "Logged! +20 XP"
                : "Log Progress"}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
