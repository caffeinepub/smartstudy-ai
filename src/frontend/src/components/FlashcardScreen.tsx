import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useSubjects } from "../hooks/useLocalStore";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Flashcard {
  id: string;
  front: string;
  back: string;
  known: boolean;
}

const FC_KEY = "ss_flashcards";

function loadCards(): Record<string, Flashcard[]> {
  try {
    const raw = localStorage.getItem(FC_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Flashcard[]>) : {};
  } catch {
    return {};
  }
}

function saveCards(data: Record<string, Flashcard[]>): void {
  localStorage.setItem(FC_KEY, JSON.stringify(data));
}

// ─── Quiz Mode ────────────────────────────────────────────────────────────────

function QuizMode({
  cards,
  subjectName: _subjectName,
  onExit,
  onUpdate,
}: {
  cards: Flashcard[];
  subjectName: string;
  onExit: () => void;
  onUpdate: (cards: Flashcard[]) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [localCards, setLocalCards] = useState<Flashcard[]>(
    cards.map((c) => ({ ...c, known: false })),
  );

  const current = localCards[idx];
  const knownCount = localCards.filter((c) => c.known).length;

  function markKnown(known: boolean) {
    const updated = localCards.map((c, i) => (i === idx ? { ...c, known } : c));
    setLocalCards(updated);
    onUpdate(updated);
    setFlipped(false);
    if (idx < localCards.length - 1) {
      setIdx(idx + 1);
    } else {
      toast.success(
        `Quiz complete! ${updated.filter((c) => c.known).length}/${updated.length} known 🎉`,
      );
    }
  }

  const _isFinished =
    idx >= localCards.length - 1 &&
    localCards[idx]?.known !== undefined &&
    localCards.every((c) => c.known !== undefined);

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft size={16} className="mr-1" /> Exit Quiz
        </Button>
        <span className="text-sm text-muted-foreground">
          {idx + 1} / {localCards.length}
        </span>
      </div>
      <Progress
        value={(knownCount / localCards.length) * 100}
        className="h-2"
      />
      <p className="text-xs text-muted-foreground text-center">
        {knownCount} / {localCards.length} known
      </p>

      {current && (
        <motion.div
          key={`${idx}-${flipped}`}
          initial={{ opacity: 0, rotateY: 90 }}
          animate={{ opacity: 1, rotateY: 0 }}
          transition={{ duration: 0.25 }}
          className="glass rounded-2xl p-8 min-h-48 flex flex-col items-center justify-center text-center cursor-pointer gap-3"
          onClick={() => setFlipped(!flipped)}
          data-ocid="flashcard.canvas_target"
        >
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {flipped ? "Answer" : "Question"}
          </span>
          <p className="text-lg font-semibold font-display">
            {flipped ? current.back : current.front}
          </p>
          {!flipped && (
            <p className="text-xs text-muted-foreground mt-2">
              Tap to reveal answer
            </p>
          )}
        </motion.div>
      )}

      {flipped && (
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1 border-destructive/60 text-destructive hover:bg-destructive/10"
            onClick={() => markKnown(false)}
            data-ocid="flashcard.secondary_button"
          >
            <XCircle size={16} className="mr-2" />
            Need practice
          </Button>
          <Button
            className="flex-1 bg-chart-3/20 text-chart-3 hover:bg-chart-3/30 border border-chart-3/40"
            onClick={() => markKnown(true)}
            data-ocid="flashcard.primary_button"
          >
            <CheckCircle2 size={16} className="mr-2" />
            Got it!
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Subject Flashcards ────────────────────────────────────────────────────────

function SubjectFlashcards({
  subjectName,
  onBack,
}: {
  subjectName: string;
  onBack: () => void;
}) {
  const [all, setAll] = useState<Record<string, Flashcard[]>>(loadCards);
  const [addOpen, setAddOpen] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [quizMode, setQuizMode] = useState(false);

  const cards = all[subjectName] ?? [];

  const persist = useCallback((updated: Record<string, Flashcard[]>) => {
    setAll(updated);
    saveCards(updated);
  }, []);

  function addCard() {
    if (!front.trim() || !back.trim()) {
      toast.error("Both front and back are required");
      return;
    }
    const card: Flashcard = {
      id: crypto.randomUUID(),
      front: front.trim(),
      back: back.trim(),
      known: false,
    };
    const updated = { ...all, [subjectName]: [...cards, card] };
    persist(updated);
    setFront("");
    setBack("");
    setAddOpen(false);
    toast.success("Card added!");
  }

  function deleteCard(id: string) {
    const updated = { ...all, [subjectName]: cards.filter((c) => c.id !== id) };
    persist(updated);
    toast.success("Card deleted");
  }

  if (quizMode) {
    return (
      <QuizMode
        cards={cards}
        subjectName={subjectName}
        onExit={() => setQuizMode(false)}
        onUpdate={(updated) => persist({ ...all, [subjectName]: updated })}
      />
    );
  }

  const knownCount = cards.filter((c) => c.known).length;

  return (
    <div className="px-4 py-5 space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft size={18} />
        </Button>
        <div>
          <h2 className="font-bold font-display">{subjectName}</h2>
          <p className="text-xs text-muted-foreground">
            {cards.length} cards · {knownCount} known
          </p>
        </div>
      </div>

      {cards.length > 0 && (
        <Progress
          value={cards.length > 0 ? (knownCount / cards.length) * 100 : 0}
          className="h-2"
        />
      )}

      <div className="flex gap-2">
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button
              className="flex-1 glow-purple"
              data-ocid="flashcard.open_modal_button"
            >
              <Plus size={16} className="mr-2" /> Add Card
            </Button>
          </DialogTrigger>
          <DialogContent
            className="max-w-sm mx-auto"
            data-ocid="flashcard.dialog"
          >
            <DialogHeader>
              <DialogTitle className="font-display">Add Flashcard</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Front (Question)</Label>
                <Textarea
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="What is Newton's 2nd law?"
                  className="bg-card/50"
                  data-ocid="flashcard.textarea"
                />
              </div>
              <div className="space-y-2">
                <Label>Back (Answer)</Label>
                <Textarea
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  placeholder="F = ma"
                  className="bg-card/50"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setAddOpen(false)}
                  className="flex-1"
                  data-ocid="flashcard.cancel_button"
                >
                  Cancel
                </Button>
                <Button
                  onClick={addCard}
                  className="flex-1 glow-purple"
                  data-ocid="flashcard.submit_button"
                >
                  Add Card
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {cards.length >= 2 && (
          <Button
            variant="outline"
            onClick={() => setQuizMode(true)}
            className="flex-1"
            data-ocid="flashcard.primary_button"
          >
            <RotateCcw size={16} className="mr-2" /> Quiz Me
          </Button>
        )}
      </div>

      {cards.length === 0 ? (
        <div
          className="glass rounded-2xl p-6 text-center"
          data-ocid="flashcard.empty_state"
        >
          <div className="text-4xl mb-2">📝</div>
          <p className="font-semibold font-display">No cards yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add flashcards to start quizzing yourself
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cards.map((card, i) => (
            <motion.div
              key={card.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-4 flex items-start gap-3"
              data-ocid={`flashcard.item.${i + 1}`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{card.front}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {card.back}
                </p>
              </div>
              {card.known && (
                <CheckCircle2
                  size={16}
                  className="text-chart-3 shrink-0 mt-0.5"
                />
              )}
              <button
                type="button"
                onClick={() => deleteCard(card.id)}
                className="w-7 h-7 rounded-lg hover:bg-destructive/20 flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
                data-ocid={`flashcard.delete_button.${i + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Flashcard Screen ─────────────────────────────────────────────────────

export default function FlashcardScreen() {
  const { data: subjects = [] } = useSubjects();
  const [selected, setSelected] = useState<string | null>(null);

  if (selected !== null) {
    return (
      <SubjectFlashcards
        subjectName={selected}
        onBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div className="min-h-screen">
      <header className="glass border-b border-border/50 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center gap-2">
          <BookOpen size={18} className="text-primary" />
          <h1 className="font-bold font-display">Flashcards</h1>
        </div>
      </header>
      <div className="max-w-md mx-auto px-4 py-5 space-y-3">
        {subjects.length === 0 ? (
          <div
            className="glass rounded-2xl p-6 text-center"
            data-ocid="flashcard.empty_state"
          >
            <div className="text-4xl mb-3">📚</div>
            <p className="font-semibold font-display">No subjects yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Add subjects in More → Subjects first
            </p>
          </div>
        ) : (
          subjects.map((s, idx) => {
            const all = loadCards();
            const cards = all[s.name] ?? [];
            const knownCount = cards.filter((c) => c.known).length;
            return (
              <motion.button
                key={s.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => setSelected(s.name)}
                className="w-full glass rounded-2xl p-4 flex items-center gap-4 text-left hover:border-primary/40 transition-all card-hover"
                data-ocid={`flashcard.item.${idx + 1}`}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-xl shrink-0">
                  📝
                </div>
                <div className="flex-1">
                  <p className="font-semibold font-display text-primary">
                    {s.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {cards.length} cards · {knownCount} known
                  </p>
                </div>
                <AnimatePresence>
                  {cards.length > 0 && (
                    <div className="text-right">
                      <p className="text-sm font-mono font-bold gradient-text">
                        {cards.length > 0
                          ? Math.round((knownCount / cards.length) * 100)
                          : 0}
                        %
                      </p>
                      <p className="text-xs text-muted-foreground">mastered</p>
                    </div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })
        )}
      </div>
    </div>
  );
}
