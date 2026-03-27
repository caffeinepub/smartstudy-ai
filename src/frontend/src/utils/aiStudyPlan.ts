import type { Subject, UserProfile } from "../backend";
import { LearningStyle } from "../backend";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AIPlanItem {
  subjectName: string;
  recommendedHours: number;
  strategy: string;
  priority: "high" | "medium" | "low";
  tip: string;
}

// ─── Strategy & Tip Generators ────────────────────────────────────────────────

function getStrategy(
  learningStyle: LearningStyle | undefined,
  difficulty: number,
): string {
  const style = learningStyle ?? LearningStyle.theory;
  const difficultyNote =
    difficulty >= 7
      ? " Focus extra sessions on the hardest concepts."
      : difficulty >= 4
        ? " Mix theory with active recall exercises."
        : " Breeze through the basics, then do spaced reviews.";

  switch (style) {
    case LearningStyle.visual:
      return `Watch video explanations, use diagrams and color-coded notes.${difficultyNote}`;
    case LearningStyle.practice:
      return `Solve practice problems, do timed mock tests daily.${difficultyNote}`;
    default:
      return `Read chapters carefully, write summary notes in your own words.${difficultyNote}`;
  }
}

function getTip(
  learningStyle: LearningStyle | undefined,
  subjectName: string,
  difficulty: number,
): string {
  const style = learningStyle ?? LearningStyle.theory;

  if (difficulty >= 8) {
    return `Break ${subjectName} into micro-topics and master one per session before moving on.`;
  }
  if (difficulty >= 6) {
    switch (style) {
      case LearningStyle.visual:
        return `Draw a concept map of ${subjectName} after each session to reinforce connections.`;
      case LearningStyle.practice:
        return `Time yourself on ${subjectName} practice sets to simulate real exam pressure.`;
      default:
        return `After reading ${subjectName}, close the book and write everything you remember in 5 minutes.`;
    }
  }
  switch (style) {
    case LearningStyle.visual:
      return `Use color-highlighting and diagrams to summarize ${subjectName} key points quickly.`;
    case LearningStyle.practice:
      return `Do at least 10 quick-fire ${subjectName} problems per session to maintain sharpness.`;
    default:
      return `Review your ${subjectName} notes aloud before bed to strengthen long-term memory.`;
  }
}

// ─── Adaptive Hours Calculation ───────────────────────────────────────────────

function calcAdaptiveHours(
  baseHours: number,
  difficulty: number,
  weaknessScore: number,
): number {
  // Apply difficulty multiplier: hard subjects (+20% per point above 5)
  let adjusted = baseHours;
  if (difficulty > 5) {
    adjusted *= 1 + (difficulty - 5) * 0.04; // +4% per difficulty point above 5
  }

  // Apply weakness multiplier: high weakness increases time
  if (weaknessScore > 5) {
    adjusted *= 1 + (weaknessScore - 5) * 0.05; // +5% per weakness point above 5
  }

  // Clamp between 0.5 and 6 hours
  return Math.round(Math.min(Math.max(adjusted, 0.5), 6) * 10) / 10;
}

// ─── Priority Assignment ──────────────────────────────────────────────────────

function getPriority(difficulty: number): "high" | "medium" | "low" {
  if (difficulty >= 7) return "high";
  if (difficulty >= 4) return "medium";
  return "low";
}

// ─── Main Generator ───────────────────────────────────────────────────────────

export function generateAIStudyPlan(
  profile: UserProfile | null,
  subjects: Subject[],
): AIPlanItem[] {
  if (!subjects || subjects.length === 0) return [];

  // Sort by difficulty descending (hardest first)
  const sorted = [...subjects].sort(
    (a, b) => Number(b.difficulty) - Number(a.difficulty),
  );

  return sorted.map((subject) => {
    const difficulty = Number(subject.difficulty);
    const weaknessScore = Number(subject.weaknessScore ?? 5);
    const baseHours = Number(subject.dailyAllocatedHours) || 1;

    const recommendedHours = calcAdaptiveHours(
      baseHours,
      difficulty,
      weaknessScore,
    );
    const strategy = getStrategy(profile?.learningStyle, difficulty);
    const tip = getTip(profile?.learningStyle, subject.name, difficulty);
    const priority = getPriority(difficulty);

    return {
      subjectName: subject.name,
      recommendedHours,
      strategy,
      priority,
      tip,
    };
  });
}

// ─── Persistence ──────────────────────────────────────────────────────────────

const AI_PLAN_KEY = "ss_ai_study_plan";

export function saveAIPlan(plan: AIPlanItem[]): void {
  try {
    localStorage.setItem(AI_PLAN_KEY, JSON.stringify(plan));
  } catch {
    // Fail silently if storage quota exceeded
  }
}

export function loadAIPlan(): AIPlanItem[] | null {
  try {
    const raw = localStorage.getItem(AI_PLAN_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AIPlanItem[];
  } catch {
    return null;
  }
}
