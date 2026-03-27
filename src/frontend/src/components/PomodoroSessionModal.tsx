import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Timer } from "lucide-react";
import { useState } from "react";
import { useSubjects } from "../hooks/useLocalStore";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface PomodoroSessionModalProps {
  open: boolean;
  durationMinutes: number;
  onClose: () => void;
  onLog: (
    subjectId: string,
    actualHours: number,
    completionPct: number,
  ) => void;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PomodoroSessionModal({
  open,
  durationMinutes,
  onClose,
  onLog,
}: PomodoroSessionModalProps) {
  const { data: subjects = [] } = useSubjects();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [completionPct, setCompletionPct] = useState(50);

  const actualHours = Math.round((durationMinutes / 60) * 100) / 100;
  const hasSubjects = subjects.length > 0;

  function handleLog() {
    if (!selectedSubjectId) return;
    onLog(selectedSubjectId, actualHours, completionPct);
    // Reset state for next session
    setSelectedSubjectId("");
    setCompletionPct(50);
  }

  function handleClose() {
    setSelectedSubjectId("");
    setCompletionPct(50);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-sm mx-auto glass border-border/60">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg">
            <span>Session Complete!</span>
            <span>🎉</span>
          </DialogTitle>
          <DialogDescription className="flex items-center gap-1.5 text-sm">
            <Timer size={14} className="text-primary shrink-0" />
            <span>
              You focused for{" "}
              <span className="font-mono font-bold text-primary">
                {durationMinutes} minutes
              </span>{" "}
              ({actualHours}h)
            </span>
          </DialogDescription>
        </DialogHeader>

        {!hasSubjects ? (
          /* No subjects state */
          <div className="py-4 text-center">
            <p className="text-sm text-muted-foreground">
              Add subjects in the Subjects tab to auto-log your sessions.
            </p>
          </div>
        ) : (
          <div className="space-y-5 py-2">
            {/* Subject Select */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Which subject did you study?
              </Label>
              <Select
                value={selectedSubjectId}
                onValueChange={setSelectedSubjectId}
              >
                <SelectTrigger className="w-full">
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

            {/* Completion % Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">
                  How much did you complete?
                </Label>
                <span className="font-mono text-sm font-bold text-primary">
                  {completionPct}%
                </span>
              </div>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[completionPct]}
                onValueChange={([v]) => setCompletionPct(v)}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Just started</span>
                <span>Half done</span>
                <span>Completed</span>
              </div>
            </div>

            {/* Actual Hours (read-only) */}
            <div className="glass rounded-xl p-3 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Session duration
              </span>
              <span className="font-mono text-sm font-bold text-primary">
                {actualHours}h logged
              </span>
            </div>
          </div>
        )}

        <DialogFooter className="flex gap-2 sm:flex-row">
          <Button variant="outline" onClick={handleClose} className="flex-1">
            Skip
          </Button>
          {hasSubjects && (
            <Button
              onClick={handleLog}
              disabled={!selectedSubjectId}
              className="flex-1 glow-purple"
            >
              Log Session
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
