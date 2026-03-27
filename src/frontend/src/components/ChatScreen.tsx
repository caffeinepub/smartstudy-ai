import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  useAllLogs,
  useSubjects,
  useUserProfile,
} from "../hooks/useLocalStore";
import {
  calcOverallFocusScore,
  calcPredictedScore,
  calcStreak,
  daysUntilExam,
} from "../utils/studyUtils";
import { getTotalXP, getXPLevel } from "../utils/xpSystem";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: Date;
}

type Intent =
  | "greeting"
  | "study_plan"
  | "predict_score"
  | "motivation"
  | "burnout_check"
  | "youtube_links"
  | "flashcard_help"
  | "progress_query"
  | "subject_query"
  | "focus"
  | "revision"
  | "pomodoro"
  | "streak"
  | "hours"
  | "xp"
  | "thanks"
  | "unknown";

const QUICK_CHIPS = [
  { label: "Show my plan", emoji: "📊" },
  { label: "Motivate me", emoji: "🔥" },
  { label: "YouTube resources", emoji: "▶️" },
  { label: "My progress", emoji: "🎯" },
  { label: "How to focus?", emoji: "⚡" },
  { label: "My XP & badges", emoji: "🌟" },
];

// ─── YouTube resource database ─────────────────────────────────────────────────────────────

const YOUTUBE_RESOURCES: Record<
  string,
  Array<{ title: string; url: string; channel: string }>
> = {
  mathematics: [
    {
      title: "Full Maths Course – 3Blue1Brown",
      url: "https://www.youtube.com/@3blue1brown",
      channel: "3Blue1Brown",
    },
    {
      title: "Algebra & Calculus – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "Maths Problem Solving – Professor Leonard",
      url: "https://www.youtube.com/@ProfessorLeonard",
      channel: "Professor Leonard",
    },
  ],
  maths: [
    {
      title: "Full Maths Course – 3Blue1Brown",
      url: "https://www.youtube.com/@3blue1brown",
      channel: "3Blue1Brown",
    },
    {
      title: "Algebra & Calculus – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
  ],
  physics: [
    {
      title: "Physics Complete Course – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "Physics Explained – Michel van Biezen",
      url: "https://www.youtube.com/@MichelvanBiezen",
      channel: "Michel van Biezen",
    },
    {
      title: "Conceptual Physics – Veritasium",
      url: "https://www.youtube.com/@veritasium",
      channel: "Veritasium",
    },
  ],
  chemistry: [
    {
      title: "Organic Chemistry – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "Chemistry Explained – Tyler DeWitt",
      url: "https://www.youtube.com/@TylerDeWitt",
      channel: "Tyler DeWitt",
    },
    {
      title: "JEE Chemistry – Chemistry Wallah",
      url: "https://www.youtube.com/@ChemistryWallah",
      channel: "Chemistry Wallah",
    },
  ],
  biology: [
    {
      title: "Biology Full Course – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "NEET Biology – Vedantu",
      url: "https://www.youtube.com/@VedantuNEET",
      channel: "Vedantu NEET",
    },
    {
      title: "Biology Explained – Amoeba Sisters",
      url: "https://www.youtube.com/@AmoebaSisters",
      channel: "Amoeba Sisters",
    },
  ],
  english: [
    {
      title: "English Grammar – BBC Learning English",
      url: "https://www.youtube.com/@bbclearningenglish",
      channel: "BBC Learning English",
    },
    {
      title: "English Writing Skills – TED-Ed",
      url: "https://www.youtube.com/@TEDed",
      channel: "TED-Ed",
    },
  ],
  history: [
    {
      title: "World History – Crash Course",
      url: "https://www.youtube.com/@crashcourse",
      channel: "Crash Course",
    },
    {
      title: "History Documentaries – Kings and Generals",
      url: "https://www.youtube.com/@KingsandGenerals",
      channel: "Kings and Generals",
    },
  ],
  geography: [
    {
      title: "Geography Full Course – Crash Course",
      url: "https://www.youtube.com/@crashcourse",
      channel: "Crash Course",
    },
    {
      title: "Geography Maps – RealLifeLore",
      url: "https://www.youtube.com/@RealLifeLore",
      channel: "RealLifeLore",
    },
  ],
  economics: [
    {
      title: "Economics – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "Economics Explained – Crash Course",
      url: "https://www.youtube.com/@crashcourse",
      channel: "Crash Course",
    },
  ],
  "computer science": [
    {
      title: "CS Full Course – CS50 Harvard",
      url: "https://www.youtube.com/@cs50",
      channel: "CS50",
    },
    {
      title: "Programming – freeCodeCamp",
      url: "https://www.youtube.com/@freecodecamp",
      channel: "freeCodeCamp",
    },
    {
      title: "DSA – Abdul Bari",
      url: "https://www.youtube.com/@abdul_bari",
      channel: "Abdul Bari",
    },
  ],
  default: [
    {
      title: "General Learning – Khan Academy",
      url: "https://www.youtube.com/c/khanacademy",
      channel: "Khan Academy",
    },
    {
      title: "Exam Tips & Study Skills – Thomas Frank",
      url: "https://www.youtube.com/@Thomasfrank",
      channel: "Thomas Frank",
    },
    {
      title: "Study With Me – Justin Sung",
      url: "https://www.youtube.com/@JustinSung",
      channel: "Justin Sung",
    },
  ],
};

function getYouTubeResourcesForSubject(subjectName: string): string {
  const key = subjectName.toLowerCase();
  const resources =
    YOUTUBE_RESOURCES[key] ??
    Object.entries(YOUTUBE_RESOURCES).find(
      ([k]) => key.includes(k) || k.includes(key),
    )?.[1] ??
    YOUTUBE_RESOURCES.default;

  return resources
    .slice(0, 3)
    .map((r) => `▶️ [${r.title}](${r.url})`)
    .join("\n");
}

// ─── Intent Detector ─────────────────────────────────────────────────────────────────

function detectIntent(input: string): Intent {
  const lower = input.toLowerCase().trim();

  if (
    /^(hi+|hello|hey|good\s*(morning|afternoon|evening)|namaste|howdy)/i.test(
      lower,
    ) &&
    lower.length < 30
  )
    return "greeting";
  if (
    /^(thanks|thank you|thx|ty|great|nice|awesome|perfect|ok|okay|cool|got it)/i.test(
      lower,
    ) &&
    lower.length < 30
  )
    return "thanks";
  if (/youtube|video|watch|channel|link|resource/.test(lower))
    return "youtube_links";
  if (/plan|schedule|timetable|generate.*plan|create.*plan/.test(lower))
    return "study_plan";
  if (
    /predict|score|percentage|marks|result|how much will i get|expected marks/.test(
      lower,
    )
  )
    return "predict_score";
  if (
    /motivat|tired|give up|lazy|stressed|anxious|scared|worried|demotivat|burnout|burned out/.test(
      lower,
    )
  )
    return "motivation";
  if (
    /how are you|what can you do|what do you do|help me|capabilities/.test(
      lower,
    )
  )
    return "burnout_check";
  if (/flashcard|flash card|quiz me|flip card/.test(lower))
    return "flashcard_help";
  if (/my progress|progress|how am i doing|overview|summary|stats/.test(lower))
    return "progress_query";
  if (/streak|consecutive|days in a row/.test(lower)) return "streak";
  if (/how many hours|total hours|hours studied|how long/.test(lower))
    return "hours";
  if (/xp|level|badge|achievement|points/.test(lower)) return "xp";
  if (
    /focus|distract|concentrate|attention|can.t study|pomodoro|timer|break/.test(
      lower,
    )
  )
    return "focus";
  if (/revision|revise|review|spaced|memory|forget|remember/.test(lower))
    return "revision";

  return "unknown";
}

// ─── AI Response Generator ─────────────────────────────────────────────────────────────

function generateAIResponse(
  input: string,
  subjects: string[],
  focusScore: number,
  predictedScore: number,
  daysLeft: number,
  learningStyle: string,
  streak: number,
  totalHoursLogged: number,
  totalXP: number,
  xpTitle: string,
): string {
  const lower = input.toLowerCase();
  const intent = detectIntent(input);

  switch (intent) {
    case "greeting":
      return `Hey there! 👋 I'm your SmartStudy AI coach.\n\nYour stats right now:\n\u2022 🔥 Streak: **${streak} days**\n\u2022 ⚡ Focus: **${focusScore}%**\n\u2022 🎯 Predicted: **${predictedScore}%**\n\u2022 🌟 Level: **${xpTitle} (${totalXP} XP)**\n\u2022 📚 Subjects: **${subjects.length > 0 ? subjects.join(", ") : "None yet"}**\n\nUse the quick buttons below or ask me anything!`;

    case "thanks":
      return `You're welcome! 😊 ${streak > 0 ? `Your ${streak}-day streak shows real dedication!` : "Keep at it — consistency builds champions!"}`;

    case "youtube_links": {
      const mentionedSubject = subjects.find((s) =>
        lower.includes(s.toLowerCase()),
      );
      if (mentionedSubject) {
        const links = getYouTubeResourcesForSubject(mentionedSubject);
        return `Best YouTube resources for **${mentionedSubject}** 🎬\n\n${links}\n\n${learningStyle === "visual" ? "As a visual learner, watch the concept explanations first!" : learningStyle === "practice" ? "Jump to problem-solving examples as a practice learner!" : "Supplement videos with your textbook notes."}`;
      }
      if (subjects.length > 0) {
        const allLinks = subjects
          .slice(0, 3)
          .map((s) => `**${s}:**\n${getYouTubeResourcesForSubject(s)}`)
          .join("\n\n");
        return `Here are YouTube resources for your subjects! 🎬\n\n${allLinks}\n\nTip: Ask \"YouTube for [subject]\" for more focused results!`;
      }
      return "Here are top study channels 🎬\n\n▶️ [Khan Academy](https://www.youtube.com/c/khanacademy) — All subjects\n▶️ [Crash Course](https://www.youtube.com/@crashcourse) — Quick overviews\n▶️ [Thomas Frank](https://www.youtube.com/@Thomasfrank) — Study skills\n\nAdd subjects first for targeted recommendations!";
    }

    case "study_plan":
      if (subjects.length === 0) {
        return "I'd love to build your plan! 📚\n\nFirst, go to **More → Subjects** and add your subjects. Once I know what you're studying, I'll create a smart personalized timetable!";
      }
      return `Here's your personalized study roadmap! 📅\n\nYou have **${daysLeft > 0 ? `${daysLeft} days` : "your set time"}** until your nearest exam.\n\nDaily plan:\n${subjects.map((s, i) => `${i + 1}. **${s}** → Study, revise Day +3, +7, +15`).join("\n")}\n\n**${learningStyle === "visual" ? "Visual learner strategy:\n• Watch YouTube videos first\n• Draw concept maps\n• Use color-coded notes" : learningStyle === "practice" ? "Practice learner strategy:\n• Solve past papers first\n• Learn theory from mistakes\n• Daily problem targets" : "Theory learner strategy:\n• Read textbook fully\n• Write summary notes\n• Create question banks"}**\n\nFocus Score: **${focusScore}%** — ${focusScore >= 70 ? "excellent, keep it up! 🏆" : "let's work on improving this! 💪"}`;

    case "predict_score":
      return `Your predicted exam score is **${predictedScore}%** 🎯\n\nFormula used:\n• Study consistency: **${Math.round(focusScore * 0.3)} pts**\n• Practice performance: **${Math.round(predictedScore * 0.4)} pts**\n• Completion rate: **${Math.round(focusScore * 0.3)} pts**\n\n${predictedScore >= 80 ? "🌟 Excellent! Keep this momentum going!" : predictedScore >= 65 ? "📈 Good! +30 min daily could push you above 80%." : "⚠️ Log sessions daily to see this number climb!"}`;

    case "motivation": {
      const quotes = [
        "Every expert was once a beginner. The struggle IS the progress!",
        "In 5 years, you'll be glad you put in the work today. Future you is counting on you.",
        "You've already made it further than you think. Look at your streak — that's real dedication!",
        "The difference between students who pass and fail isn't intelligence — it's consistency.",
        "Your brain literally grows stronger when you study hard topics!",
      ];
      const quote = quotes[Math.floor(Math.random() * quotes.length)];
      return `${quote} 💪\n\n**Your stats prove you're trying:**\n• 🔥 ${streak} day streak\n• 📚 ${totalHoursLogged}h of logged study\n• 🌟 ${totalXP} XP earned\n• 🎯 Predicted score: ${predictedScore}%\n\nOpen **More → Pomodoro Timer** and do ONE 25-minute session right now. You'll feel better immediately! 🚀`;
    }

    case "burnout_check":
      return `I'm your AI study coach, always ready to help! 🤖\u2728\n\nHere's what I can do:\n📅 **Study Planning** — Personalized timetable\n🎯 **Score Prediction** — Estimate your performance\n⚡ **Focus Tips** — Beat distractions\n▶️ **YouTube Resources** — Best videos per subject\n🧠 **Revision Strategy** — Spaced repetition guide\n🔥 **Motivation** — When you feel like giving up\n🌟 **XP & Badges** — Gamified progress tracking\n\nJust type naturally!`;

    case "flashcard_help":
      return `Flashcards are a powerful memory tool! 📝\n\nHow to use SmartStudy flashcards:\n1. Go to the **Cards tab** in the bottom navigation\n2. Select a subject\n3. Add cards with a question and answer\n4. Hit **Quiz Me** to test yourself\n5. Mark cards as \"Got it\" or \"Need practice\"\n\nThis uses **active recall** — one of the most scientifically proven study methods. It's 3x more effective than re-reading!`;

    case "progress_query":
      return `Here's your full progress overview! 📊\n\n• 🔥 Streak: **${streak} days**\n• ⏰ Total hours: **${totalHoursLogged}h**\n• ⚡ Focus score: **${focusScore}%**\n• 🎯 Predicted score: **${predictedScore}%**\n• 🌟 XP: **${totalXP} (${xpTitle})**\n• 📚 Subjects: **${subjects.length > 0 ? subjects.join(", ") : "None added yet"}**\n\n${subjects.length === 0 ? "Add subjects to get started!" : "Check **Analytics** for detailed charts and badges!"}`;

    case "streak":
      return `Your study streak is **${streak} days** 🔥\n\n${streak === 0 ? "Start today! Log your first session in More → Log Progress." : streak >= 7 ? "Amazing! A 7+ day streak puts you ahead of 80% of students!" : `Great start! ${7 - streak} more days to hit your first major milestone!`}\n\nTip: Even 30 minutes counts — consistency beats intensity every time.`;

    case "hours":
      return `You've logged **${totalHoursLogged} study hours** total! 📊\n\n${totalHoursLogged === 0 ? "Start logging sessions in More → Log Progress!" : totalHoursLogged >= 50 ? "Impressive! 50+ hours shows serious commitment." : "Every hour counts! Log consistently to see this grow."}\n\nAim for **${subjects.length > 0 ? `${subjects.length}–2h` : "3–4h"}** per day across your subjects.`;

    case "xp":
      return `Your XP stats 🌟\n\n• Total XP: **${totalXP}**\n• Level: **${xpTitle}**\n\nHow to earn XP:\n• Log a study session: **+20 XP**\n• Add a subject: **+10 XP**\n• Complete revision: **+30 XP**\n• 7-day streak bonus: **+100 XP**\n• Unlock a badge: **+50 XP**\n\nCheck the **Analytics tab** to see all your badges and achievements!`;

    case "focus":
      return `Your Focus Score is **${focusScore}%** ⚡\n\nTop ways to improve:\n1. **Pomodoro Technique** — 25 min study, 5 min break (use More tab!)\n2. **Phone-free zone** — put it in another room\n3. **One task at a time** — multitasking cuts productivity 40%\n4. **Clear workspace** — tidy desk = tidy mind\n5. **Lo-fi background music** — reduces mental wandering\n\n${focusScore >= 70 ? "You're already doing great! These tweaks will make you exceptional. 🏆" : "Start with ONE 25-minute Pomodoro today. Small wins build momentum!"}`;

    case "revision":
      return "Smart revision uses **spaced repetition** 🧠\n\nScience-backed schedule:\n📖 **Day 1** — Initial study\n🔄 **Day +3** — Quick revision (30 min)\n📚 **Day +7** — Deep revision (hard concepts)\n✏️ **Day +15** — Mock test\n\nWhy this works:\n• Forces active recall (3x more effective than re-reading)\n• Targets the Ebbinghaus forgetting curve\n• Prevents last-minute cramming\n\nGo to **More → Revision Schedule** to track your revision events!";

    default: {
      // Check if subject mentioned
      const mentionedSubject = subjects.find(
        (s) =>
          lower.includes(s.toLowerCase()) ||
          lower.includes(s.toLowerCase().split(" ")[0]),
      );
      if (mentionedSubject) {
        const links = getYouTubeResourcesForSubject(mentionedSubject);
        return `Let me help with **${mentionedSubject}**! 📚\n\n**YouTube Resources:**\n${links}\n\n**Strategy for ${mentionedSubject}:**\n${learningStyle === "visual" ? "• Watch explanations first, then read notes\n• Draw diagrams and concept maps" : learningStyle === "practice" ? "• Solve 10+ practice problems daily\n• Review mistakes immediately" : "• Read the textbook chapter fully\n• Write summary notes in your own words"}\n\nLog your session afterward in **More → Log Progress**!`;
      }
      return `Here to help! 😊\n\nYour stats: Focus **${focusScore}%** · Streak **${streak} days** · Predicted **${predictedScore}%**\n\nTry asking:\n• \"YouTube resources for Physics\"\n• \"Create my study plan\"\n• \"How to improve focus\"\n• \"Motivate me\"\n• \"My XP & badges\"`;
    }
  }
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "ai",
      content:
        "Hey there! 👋 I'm your SmartStudy AI coach. I can help you with study plans, YouTube resources, score predictions, focus tips, and more.\n\nWhat would you like to work on today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: subjects = [] } = useSubjects();
  const { data: allLogs = [] } = useAllLogs();
  const { data: profile } = useUserProfile();

  const focusScore = calcOverallFocusScore(allLogs);
  const predictedScore = calcPredictedScore(allLogs);
  const daysLeft = daysUntilExam(subjects);
  const streak = calcStreak(allLogs);
  const totalHoursLogged =
    Math.round(
      allLogs.reduce((sum, l) => sum + Number(l.actualHours) / 100, 0) * 10,
    ) / 10;
  const subjectNames = subjects.map((s) => s.name);
  const learningStyle = profile?.learningStyle ?? "theory";
  const totalXP = getTotalXP();
  const xpLevel = getXPLevel();

  const messageCount = messages.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on message count change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageCount, isTyping]);

  function sendMessage(text: string) {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const delay = 600 + Math.random() * 400;
    setTimeout(() => {
      const aiResponse = generateAIResponse(
        text,
        subjectNames,
        focusScore,
        predictedScore,
        daysLeft,
        learningStyle,
        streak,
        totalHoursLogged,
        totalXP,
        xpLevel.title,
      );
      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: "ai",
        content: aiResponse,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
    }, delay);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <header className="glass border-b border-border/50 px-4 py-3 shrink-0">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center glow-purple">
            <Bot size={18} className="text-primary" />
          </div>
          <div>
            <h1 className="font-semibold font-display text-sm">
              SmartStudy AI
            </h1>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-chart-3 animate-pulse" />
              <span className="text-xs text-muted-foreground">
                Active coach
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Quick Chips */}
      <div className="px-4 py-2 shrink-0 max-w-md mx-auto w-full">
        <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1">
          {QUICK_CHIPS.map((chip) => (
            <button
              type="button"
              key={chip.label}
              onClick={() => sendMessage(chip.label)}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/60 bg-card/50 text-xs font-medium hover:border-primary/60 hover:bg-primary/10 transition-colors"
              data-ocid="chat.button"
            >
              <span>{chip.emoji}</span>
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4 max-w-md mx-auto w-full">
        <div className="space-y-4 py-2">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "ai" && (
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-1">
                    <Sparkles size={12} className="text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-card border border-border/60 text-card-foreground rounded-tl-sm"
                  }`}
                >
                  <FormattedMessage content={msg.content} />
                  <p
                    className={`text-[10px] mt-1 ${
                      msg.role === "user"
                        ? "text-primary-foreground/60"
                        : "text-muted-foreground"
                    }`}
                  >
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                {msg.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-1">
                    <User size={12} className="text-secondary-foreground" />
                  </div>
                )}
              </motion.div>
            ))}

            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="flex gap-2 justify-start"
              >
                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <Sparkles size={12} className="text-primary" />
                </div>
                <div className="bg-card border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center">
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:0ms]" />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:150ms]" />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="shrink-0 px-4 pb-4 pt-2 glass border-t border-border/50 max-w-md mx-auto w-full">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about your study plan..."
            className="flex-1 bg-card/50 border-border/60 text-sm"
            disabled={isTyping}
            data-ocid="chat.search_input"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isTyping}
            className="glow-purple shrink-0"
            data-ocid="chat.submit_button"
          >
            <Send size={16} />
          </Button>
        </form>
      </div>
    </div>
  );
}

// ─── Formatted message with markdown-lite ────────────────────────────────────────────

interface TextPart {
  id: string;
  content: string;
  bold: boolean;
}

function parseBold(text: string): TextPart[] {
  return text.split(/\*\*(.*?)\*\*/g).map((part, idx) => ({
    id: `${idx}-${part.slice(0, 6)}`,
    content: part,
    bold: idx % 2 === 1,
  }));
}

function BoldText({ text }: { text: string }) {
  return (
    <>
      {parseBold(text).map(({ id, content, bold }) =>
        bold ? (
          <strong key={id}>{content}</strong>
        ) : (
          <span key={id}>{content}</span>
        ),
      )}
    </>
  );
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const lineKey = `line-${i}-${line.slice(0, 8)}`;
        if (!line.trim()) return <br key={lineKey} />;

        const linkMatch = line.match(
          /^(▶️\s*)\[(.+?)\]\((https?:\/\/.+?)\)(.*)$/,
        );
        if (linkMatch) {
          return (
            <p key={lineKey} className="pl-1 flex items-center gap-1">
              <span>{linkMatch[1]}</span>
              <a
                href={linkMatch[3]}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors font-medium"
              >
                {linkMatch[2]}
              </a>
              {linkMatch[4] && <span>{linkMatch[4]}</span>}
            </p>
          );
        }

        const isList = line.startsWith("•") || /^\d+\./.test(line);
        return (
          <p key={lineKey} className={isList ? "pl-2" : undefined}>
            <BoldText text={line} />
          </p>
        );
      })}
    </div>
  );
}
