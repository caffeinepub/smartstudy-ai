import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Brain,
  Coffee,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "work" | "break";

interface Preset {
  label: string;
  work: number;
  breakTime: number;
}

// Fixed-length slots for session counter display
const POMODORO_SLOTS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];

const PRESETS: Preset[] = [
  { label: "Classic", work: 25, breakTime: 5 },
  { label: "Short", work: 15, breakTime: 10 },
  { label: "Deep", work: 50, breakTime: 10 },
  { label: "Sprint", work: 45, breakTime: 15 },
];

interface PomodoroTimerProps {
  onWorkSessionComplete?: (durationMinutes: number) => void;
}

export default function PomodoroTimer({
  onWorkSessionComplete,
}: PomodoroTimerProps = {}) {
  const [preset, setPreset] = useState(0);
  const [phase, setPhase] = useState<Phase>("work");
  const [timeLeft, setTimeLeft] = useState(PRESETS[0].work * 60);
  const [running, setRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentPreset = PRESETS[preset];
  const totalSeconds =
    phase === "work" ? currentPreset.work * 60 : currentPreset.breakTime * 60;
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100;

  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progress / 100) * circumference;

  const phaseColor =
    phase === "work" ? "oklch(0.62 0.26 290)" : "oklch(0.72 0.2 150)";

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setTimeLeft((prev) => {
      if (prev <= 1) {
        stopTimer();
        setRunning(false);
        // Play a soft notification (no audio API needed, just transition)
        if (phase === "work") {
          // Fire callback BEFORE transitioning so the modal can capture duration
          onWorkSessionComplete?.(PRESETS[preset].work);
          setCompletedSessions((c) => c + 1);
          setPhase("break");
          return PRESETS[preset].breakTime * 60;
        }
        setPhase("work");
        return PRESETS[preset].work * 60;
      }
      return prev - 1;
    });
  }, [phase, preset, stopTimer, onWorkSessionComplete]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      stopTimer();
    }
    return stopTimer;
  }, [running, tick, stopTimer]);

  function reset() {
    stopTimer();
    setRunning(false);
    setPhase("work");
    setTimeLeft(currentPreset.work * 60);
  }

  function changePreset(idx: number) {
    stopTimer();
    setRunning(false);
    setPreset(idx);
    setPhase("work");
    setTimeLeft(PRESETS[idx].work * 60);
  }

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");

  return (
    <AnimatePresence>
      <motion.div
        className={`min-h-screen flex flex-col transition-colors duration-500 ${
          focusMode ? "bg-background" : ""
        }`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Focus mode overlay */}
        {focusMode && (
          <div className="fixed inset-0 bg-background/95 backdrop-blur-xl z-40 flex flex-col items-center justify-center gap-8">
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="flex flex-col items-center gap-6"
            >
              {/* Giant timer */}
              <div className="relative w-56 h-56">
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="Pomodoro timer"
                >
                  <title>Pomodoro Timer</title>
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-muted/30"
                  />
                  <motion.circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke={phaseColor}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                    animate={{ strokeDashoffset: strokeOffset }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-bold font-mono">
                    {mins}:{secs}
                  </span>
                  <span className="text-sm text-muted-foreground mt-1 capitalize">
                    {phase}
                  </span>
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  className="w-14 h-14 rounded-2xl"
                  onClick={reset}
                >
                  <RotateCcw size={20} />
                </Button>
                <Button
                  size="icon"
                  className="w-16 h-16 rounded-2xl glow-purple text-xl"
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? (
                    <Pause size={24} />
                  ) : (
                    <Play size={24} className="ml-1" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="w-14 h-14 rounded-2xl"
                  onClick={() => setFocusMode(false)}
                >
                  <Minimize2 size={20} />
                </Button>
              </div>

              <p className="text-muted-foreground text-sm">
                {phase === "work" ? "Stay focused! 🧠" : "Take a breather! 🌿"}
              </p>
            </motion.div>
          </div>
        )}

        {/* Normal view */}
        <div className="px-4 py-5 space-y-5 max-w-md mx-auto w-full">
          {/* Presets */}
          <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1">
            {PRESETS.map((p, i) => (
              <button
                type="button"
                key={p.label}
                onClick={() => changePreset(i)}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                  preset === i
                    ? "bg-primary text-primary-foreground border-primary glow-purple"
                    : "border-border/60 text-muted-foreground hover:border-primary/50"
                }`}
              >
                {p.label} {p.work}/{p.breakTime}
              </button>
            ))}
          </div>

          {/* Phase indicator */}
          <div className="flex gap-2 justify-center">
            <Badge
              variant={phase === "work" ? "default" : "outline"}
              className="gap-1"
            >
              <Brain size={12} />
              Work {currentPreset.work}m
            </Badge>
            <Badge
              variant={phase === "break" ? "default" : "outline"}
              className="gap-1"
            >
              <Coffee size={12} />
              Break {currentPreset.breakTime}m
            </Badge>
          </div>

          {/* Timer Ring */}
          <motion.div
            className="flex flex-col items-center"
            animate={running && phase === "work" ? { scale: [1, 1.01, 1] } : {}}
            transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY }}
          >
            <div className="relative w-52 h-52">
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Focus timer progress"
              >
                <title>Focus Timer</title>
                {/* Background track */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-muted/30"
                />
                {/* Progress arc */}
                <motion.circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={phaseColor}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  style={{
                    filter: `drop-shadow(0 0 8px ${phaseColor}60)`,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold font-mono gradient-text">
                  {mins}:{secs}
                </span>
                <span className="text-sm text-muted-foreground capitalize mt-1">
                  {phase === "work" ? "🧠 Focus" : "☕ Break"}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
          </motion.div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="w-12 h-12 rounded-2xl"
              onClick={reset}
            >
              <RotateCcw size={18} />
            </Button>
            <Button
              size="icon"
              className={`w-16 h-16 rounded-2xl ${running ? "bg-secondary" : "glow-purple"}`}
              onClick={() => setRunning((r) => !r)}
            >
              {running ? (
                <Pause size={22} />
              ) : (
                <Play size={22} className="ml-1" />
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="w-12 h-12 rounded-2xl"
              onClick={() => setFocusMode(true)}
              title="Focus mode"
            >
              <Maximize2 size={18} />
            </Button>
          </div>

          {/* Session counter */}
          <div className="glass rounded-2xl p-4">
            <p className="text-sm font-semibold font-display mb-3">
              Today's Progress
            </p>
            <div className="flex items-center gap-3">
              <div className="flex gap-2">
                {POMODORO_SLOTS.map((slot, i) => (
                  <div
                    key={slot}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all ${
                      i < completedSessions
                        ? "bg-primary text-primary-foreground glow-purple"
                        : i === completedSessions && running && phase === "work"
                          ? "bg-primary/30 border border-primary animate-pulse"
                          : "bg-muted/30 border border-border/40"
                    }`}
                  >
                    {i < completedSessions ? "🍅" : "○"}
                  </div>
                ))}
              </div>
              <div className="ml-auto text-right">
                <p className="text-xl font-bold font-mono text-primary">
                  {completedSessions}
                </p>
                <p className="text-xs text-muted-foreground">sessions done</p>
              </div>
            </div>
            {completedSessions >= 4 && (
              <p className="text-xs text-chart-3 mt-2 font-medium">
                🎉 Time for a long break! Take 15-30 minutes.
              </p>
            )}
          </div>

          {/* Tips */}
          <div className="glass rounded-2xl p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Pomodoro Tips
            </p>
            {[
              {
                id: "phone",
                text: "Put your phone face-down during work sessions",
              },
              {
                id: "water",
                text: "Drink water during breaks, not social media",
              },
              {
                id: "long-break",
                text: `After 4 sessions, take a ${currentPreset.breakTime * 3}-minute long break`,
              },
            ].map((tip) => (
              <p
                key={tip.id}
                className="text-xs text-muted-foreground flex items-start gap-2"
              >
                <span className="text-primary mt-0.5">•</span>
                {tip.text}
              </p>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
