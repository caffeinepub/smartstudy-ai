import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, RefreshCw, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useSubjects, useUserProfile } from "../hooks/useLocalStore";
import type { AIPlanItem } from "../utils/aiStudyPlan";
import {
  generateAIStudyPlan,
  loadAIPlan,
  saveAIPlan,
} from "../utils/aiStudyPlan";

// ─── Priority badge variant mapping ──────────────────────────────────────────

const priorityVariant: Record<
  AIPlanItem["priority"],
  "destructive" | "secondary" | "outline"
> = {
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

const priorityLabel: Record<AIPlanItem["priority"], string> = {
  high: "High Priority",
  medium: "Medium",
  low: "Low",
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function AIStudyPlan() {
  const { data: profile } = useUserProfile();
  const { data: subjects = [] } = useSubjects();
  const [plan, setPlan] = useState<AIPlanItem[]>(() => loadAIPlan() ?? []);
  const [isGenerating, setIsGenerating] = useState(false);

  const regenerate = useCallback(() => {
    setIsGenerating(true);
    // Small timeout for UX feedback
    setTimeout(() => {
      const newPlan = generateAIStudyPlan(profile, subjects);
      saveAIPlan(newPlan);
      setPlan(newPlan);
      setIsGenerating(false);
    }, 400);
  }, [profile, subjects]);

  // Auto-generate on first render if no plan or subjects changed
  useEffect(() => {
    if (subjects.length === 0) return;
    const cached = loadAIPlan();
    const cachedNames = (cached ?? []).map((p) => p.subjectName).join(",");
    const currentNames = subjects.map((s) => s.name).join(",");
    if (!cached || cachedNames !== currentNames) {
      const newPlan = generateAIStudyPlan(profile, subjects);
      saveAIPlan(newPlan);
      setPlan(newPlan);
    }
  }, [profile, subjects]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
      className="space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-accent" />
          <h2 className="font-semibold font-display">AI Study Plan</h2>
          <Badge
            variant="outline"
            className="text-xs border-accent/50 text-accent bg-accent/10 ml-1"
          >
            AI Generated
          </Badge>
        </div>
        {subjects.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs gap-1 border-accent/40 text-accent hover:bg-accent/10"
            onClick={regenerate}
            disabled={isGenerating}
          >
            <RefreshCw
              size={11}
              className={isGenerating ? "animate-spin" : ""}
            />
            Regenerate
          </Button>
        )}
      </div>

      {/* Empty State */}
      {subjects.length === 0 ? (
        <div className="rounded-2xl p-5 text-center border border-accent/20 bg-accent/5">
          <BookOpen size={28} className="text-accent/40 mx-auto mb-2" />
          <p className="text-sm font-medium font-display text-muted-foreground">
            Add subjects to get your AI plan
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            Your personalized plan will appear here
          </p>
        </div>
      ) : (
        /* Plan Cards */
        <div className="space-y-3">
          {plan.map((item, idx) => (
            <motion.div
              key={item.subjectName}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.07, duration: 0.35 }}
              className="glass rounded-xl p-4 border-l-2 border-accent/60 bg-accent/3"
            >
              {/* Card Top Row */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold font-display text-sm truncate">
                    {item.subjectName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-sm font-bold text-primary">
                    {item.recommendedHours}h
                  </span>
                  <Badge
                    variant={priorityVariant[item.priority]}
                    className="text-xs whitespace-nowrap"
                  >
                    {priorityLabel[item.priority]}
                  </Badge>
                </div>
              </div>

              {/* Strategy */}
              <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                {item.strategy}
              </p>

              {/* Tip */}
              <div className="flex items-start gap-1.5">
                <Sparkles size={11} className="text-accent shrink-0 mt-0.5" />
                <p className="text-xs italic text-accent/80">{item.tip}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
