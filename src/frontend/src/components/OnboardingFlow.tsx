import { Button } from "@/components/ui/button";
import { Brain, Check, ChevronRight, Clock, Loader2, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DistractionLevel,
  LearningStyle,
  StudyTimePreference,
} from "../backend";
import { useSaveUserProfile } from "../hooks/useLocalStore";

type Step = 1 | 2 | 3;

interface Selection {
  learningFormat?: LearningStyle;
  studyTime?: StudyTimePreference;
  distraction?: DistractionLevel;
}

const learningOptions = [
  {
    value: LearningStyle.visual,
    label: "Videos & Diagrams",
    emoji: "🎥",
    desc: "I learn best through visuals",
  },
  {
    value: LearningStyle.theory,
    label: "Notes & Reading",
    emoji: "📚",
    desc: "I prefer reading and taking notes",
  },
  {
    value: LearningStyle.practice,
    label: "Practice & Questions",
    emoji: "✏️",
    desc: "I learn by doing and testing",
  },
];

const timeOptions = [
  {
    value: StudyTimePreference.morning,
    label: "Morning",
    emoji: "🌅",
    desc: "I'm sharpest before noon",
  },
  {
    value: StudyTimePreference.night,
    label: "Night",
    emoji: "🌙",
    desc: "I'm focused after sunset",
  },
];

const distractionOptions = [
  {
    value: DistractionLevel.low,
    label: "Rarely",
    emoji: "🎯",
    desc: "I can focus for hours",
  },
  {
    value: DistractionLevel.medium,
    label: "Sometimes",
    emoji: "⚡",
    desc: "I need occasional breaks",
  },
  {
    value: DistractionLevel.high,
    label: "Often",
    emoji: "😅",
    desc: "I get distracted easily",
  },
];

const steps = [
  {
    step: 1 as Step,
    icon: Brain,
    title: "How do you learn best?",
    subtitle: "This helps us personalize your study strategy",
  },
  {
    step: 2 as Step,
    icon: Clock,
    title: "When do you study best?",
    subtitle: "We'll schedule your toughest tasks accordingly",
  },
  {
    step: 3 as Step,
    icon: Zap,
    title: "How easily do you get distracted?",
    subtitle: "We'll set the right focus intervals for you",
  },
];

interface OnboardingFlowProps {
  onComplete?: () => void;
}

export default function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<Step>(1);
  const [selection, setSelection] = useState<Selection>({});
  const { mutateAsync: saveProfile, isPending } = useSaveUserProfile();

  const currentStep = steps.find((s) => s.step === step)!;

  async function handleComplete() {
    if (
      !selection.learningFormat ||
      !selection.studyTime ||
      !selection.distraction
    ) {
      toast.error("Please complete all steps");
      return;
    }

    try {
      await saveProfile({
        learningStyle: selection.learningFormat,
        studyTimePreference: selection.studyTime,
        distractionLevel: selection.distraction,
        onboardingComplete: true,
        consecutiveDays: 0n,
        streakCount: 0n,
      });
      toast.success("Welcome to SmartStudy AI! 🎉");
      onComplete?.();
    } catch {
      // Even if backend save fails, let user proceed
      toast.success("Welcome to SmartStudy AI! 🎉");
      onComplete?.();
    }
  }

  function canProceed() {
    if (step === 1) return !!selection.learningFormat;
    if (step === 2) return !!selection.studyTime;
    if (step === 3) return !!selection.distraction;
    return false;
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="fixed inset-0 grid-bg opacity-30 pointer-events-none" />
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/20 mb-4 glow-purple">
            <span className="text-3xl">🧠</span>
          </div>
          <h1 className="text-3xl font-bold gradient-text font-display">
            SmartStudy AI
          </h1>
          <p className="text-muted-foreground mt-1">
            Your intelligent study coach
          </p>
        </motion.div>

        {/* Progress indicator */}
        <div className="flex gap-2 mb-8 justify-center">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i <= step ? "bg-primary w-12" : "bg-muted w-8"
              }`}
            />
          ))}
        </div>

        {/* Step card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <div className="glass rounded-2xl p-6 mb-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <currentStep.icon size={20} className="text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground font-display">
                    {currentStep.title}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {currentStep.subtitle}
                  </p>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {step === 1 &&
                  learningOptions.map((opt) => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={selection.learningFormat === opt.value}
                      onClick={() =>
                        setSelection((prev) => ({
                          ...prev,
                          learningFormat: opt.value,
                        }))
                      }
                    />
                  ))}

                {step === 2 &&
                  timeOptions.map((opt) => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={selection.studyTime === opt.value}
                      onClick={() =>
                        setSelection((prev) => ({
                          ...prev,
                          studyTime: opt.value,
                        }))
                      }
                    />
                  ))}

                {step === 3 &&
                  distractionOptions.map((opt) => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={selection.distraction === opt.value}
                      onClick={() =>
                        setSelection((prev) => ({
                          ...prev,
                          distraction: opt.value,
                        }))
                      }
                    />
                  ))}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex gap-3">
              {step > 1 && (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep((prev) => (prev - 1) as Step)}
                >
                  Back
                </Button>
              )}
              {step < 3 ? (
                <Button
                  className="flex-1 glow-purple"
                  disabled={!canProceed()}
                  onClick={() => setStep((prev) => (prev + 1) as Step)}
                >
                  Continue <ChevronRight size={16} className="ml-1" />
                </Button>
              ) : (
                <Button
                  className="flex-1 glow-purple"
                  disabled={!canProceed() || isPending}
                  onClick={handleComplete}
                >
                  {isPending ? (
                    <Loader2 size={16} className="animate-spin mr-2" />
                  ) : (
                    <Check size={16} className="mr-2" />
                  )}
                  {isPending ? "Setting up..." : "Start Learning"}
                </Button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Step counter */}
        <p className="text-center text-xs text-muted-foreground mt-4">
          Step {step} of 3
        </p>
      </div>
    </div>
  );
}

interface OptionCardProps {
  emoji: string;
  label: string;
  desc: string;
  selected: boolean;
  onClick: () => void;
}

function OptionCard({
  emoji,
  label,
  desc,
  selected,
  onClick,
}: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center gap-4 ${
        selected
          ? "border-primary bg-primary/10 glow-purple"
          : "border-border bg-card/50 hover:border-primary/50 hover:bg-card"
      }`}
    >
      <span className="text-2xl">{emoji}</span>
      <div className="flex-1">
        <p className="font-semibold text-sm font-display">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      {selected && (
        <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
          <Check size={12} className="text-primary-foreground" />
        </div>
      )}
    </button>
  );
}
