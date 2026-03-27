import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Edit3,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { Subject } from "../backend";
import {
  useAddSubject,
  useDeleteSubject,
  useSubjects,
  useUpdateSubject,
} from "../hooks/useLocalStore";
import { ALL_BADGES, checkAndUnlockBadges } from "../utils/badges";
import { getSubjectNotes } from "../utils/sessionNotes";
import { XP_VALUES, addXP } from "../utils/xpSystem";

// ─── Sample subjects ────────────────────────────────────────────────────────────────

const SAMPLE_SUBJECTS = [
  { name: "Mathematics", difficulty: 8, weaknessScore: 7, daysToExam: 30 },
  { name: "Physics", difficulty: 7, weaknessScore: 5, daysToExam: 30 },
  { name: "Chemistry", difficulty: 6, weaknessScore: 4, daysToExam: 35 },
  { name: "English", difficulty: 4, weaknessScore: 3, daysToExam: 40 },
];

// ─── Add/Edit Form ────────────────────────────────────────────────────────────────

interface SubjectFormData {
  name: string;
  difficulty: number;
  weaknessScore: number;
  daysToExam: number;
}

interface SubjectFormProps {
  initial?: SubjectFormData;
  onSubmit: (data: SubjectFormData) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
  submitLabel: string;
}

function SubjectForm({
  initial,
  onSubmit,
  onCancel,
  isLoading,
  submitLabel,
}: SubjectFormProps) {
  const [form, setForm] = useState<SubjectFormData>(
    initial ?? { name: "", difficulty: 5, weaknessScore: 5, daysToExam: 30 },
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Subject name is required");
      return;
    }
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="subject-name">Subject Name</Label>
        <Input
          id="subject-name"
          value={form.name}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, name: e.target.value }))
          }
          placeholder="e.g. Mathematics, Physics..."
          className="bg-card/50"
          disabled={!!initial}
          data-ocid="subject.input"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Difficulty Level</Label>
          <span className="text-sm font-mono font-bold text-primary">
            {form.difficulty}/10
          </span>
        </div>
        <Slider
          value={[form.difficulty]}
          onValueChange={([v]) =>
            setForm((prev) => ({ ...prev, difficulty: v }))
          }
          min={1}
          max={10}
          step={1}
          className="py-1"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Easy</span>
          <span>Hard</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Weakness Score</Label>
          <span className="text-sm font-mono font-bold text-chart-5">
            {form.weaknessScore}/10
          </span>
        </div>
        <Slider
          value={[form.weaknessScore]}
          onValueChange={([v]) =>
            setForm((prev) => ({ ...prev, weaknessScore: v }))
          }
          min={1}
          max={10}
          step={1}
          className="py-1"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Strong</span>
          <span>Weak</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Days Until Exam</Label>
          <span className="text-sm font-mono font-bold text-chart-4">
            {form.daysToExam} days
          </span>
        </div>
        <Slider
          value={[form.daysToExam]}
          onValueChange={([v]) =>
            setForm((prev) => ({ ...prev, daysToExam: v }))
          }
          min={1}
          max={180}
          step={1}
          className="py-1"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>1 day</span>
          <span>180 days</span>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          data-ocid="subject.cancel_button"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          className="flex-1 glow-purple"
          data-ocid="subject.submit_button"
        >
          {isLoading && <Loader2 size={14} className="animate-spin mr-2" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

// ─── Subject Card ───────────────────────────────────────────────────────────────────

interface SubjectCardProps {
  subject: Subject;
  onDelete: (name: string) => void;
  onEdit: (subject: Subject) => void;
  isDeleting: boolean;
  index: number;
}

function SubjectCard({
  subject,
  onDelete,
  onEdit,
  isDeleting,
  index,
}: SubjectCardProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const notes = getSubjectNotes(subject.name);

  const daysLeft = Math.max(
    0,
    Math.ceil(
      (Number(subject.targetExamDate) / 1_000_000 - Date.now()) /
        (1000 * 60 * 60 * 24),
    ),
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass rounded-2xl p-4"
      data-ocid={`subject.item.${index + 1}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <BookOpen size={16} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="font-semibold font-display truncate">
              {subject.name}
            </p>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(subject)}
                className="w-7 h-7 rounded-lg hover:bg-muted/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                data-ocid={`subject.edit_button.${index + 1}`}
              >
                <Edit3 size={14} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(subject.name)}
                disabled={isDeleting}
                className="w-7 h-7 rounded-lg hover:bg-destructive/20 flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
                data-ocid={`subject.delete_button.${index + 1}`}
              >
                {isDeleting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={
                Number(subject.difficulty) >= 7 ? "destructive" : "secondary"
              }
              className="text-xs"
            >
              Difficulty: {Number(subject.difficulty)}/10
            </Badge>
            <Badge
              variant={
                Number(subject.weaknessScore) >= 7 ? "destructive" : "outline"
              }
              className="text-xs"
            >
              Weakness: {Number(subject.weaknessScore)}/10
            </Badge>
            <Badge
              variant="outline"
              className="text-xs flex items-center gap-1"
            >
              <CalendarDays size={10} />
              {daysLeft > 0 ? `${daysLeft}d left` : "Exam passed"}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {Number(subject.dailyAllocatedHours)}h/day
            </Badge>
          </div>
        </div>
      </div>

      {/* Session Notes collapsible */}
      {notes.length > 0 && (
        <Collapsible open={notesOpen} onOpenChange={setNotesOpen}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="mt-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown
                size={12}
                className={`transition-transform ${notesOpen ? "rotate-180" : ""}`}
              />
              {notes.length} session note{notes.length !== 1 ? "s" : ""}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-2 space-y-2">
              {notes.map((n) => (
                <div
                  key={n.timestamp}
                  className="bg-muted/30 rounded-lg p-2.5 text-xs"
                >
                  <p className="text-muted-foreground mb-1">
                    {new Date(n.timestamp).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p>{n.note}</p>
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────────────

export default function SubjectsTab() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<Subject | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: subjects = [], isLoading } = useSubjects();
  const { mutateAsync: addSubject, isPending: isAdding } = useAddSubject();
  const { mutateAsync: deleteSubject } = useDeleteSubject();
  const { mutateAsync: updateSubject, isPending: isUpdating } =
    useUpdateSubject();

  async function handleAdd(data: {
    name: string;
    difficulty: number;
    weaknessScore: number;
    daysToExam: number;
  }) {
    const examDate =
      BigInt(Date.now() + data.daysToExam * 24 * 60 * 60 * 1000) * 1_000_000n;
    const daysLeftFactor = Math.max(1, Math.min(data.daysToExam, 60)) / 60;
    const allocated = Math.min(
      Math.max(
        Math.ceil((data.difficulty * data.weaknessScore * daysLeftFactor) / 10),
        1,
      ),
      6,
    );

    try {
      await addSubject({
        name: data.name,
        difficulty: BigInt(data.difficulty),
        weaknessScore: BigInt(data.weaknessScore),
        targetExamDate: examDate,
        dailyAllocatedHours: BigInt(allocated),
      });

      // XP + badges for adding subject
      addXP("Added subject", XP_VALUES.ADD_SUBJECT);
      const newBadges = checkAndUnlockBadges();
      for (const badgeId of newBadges) {
        const badge = ALL_BADGES.find((b) => b.id === badgeId);
        if (badge)
          toast.success(`${badge.icon} Badge unlocked: ${badge.title}!`);
      }

      toast.success(`${data.name} added! +10 XP`);
      setAddDialogOpen(false);
    } catch {
      toast.error("Failed to add subject");
    }
  }

  async function handleUpdate(data: {
    name: string;
    difficulty: number;
    weaknessScore: number;
    daysToExam: number;
  }) {
    if (!editSubject) return;
    const examDate =
      BigInt(Date.now() + data.daysToExam * 24 * 60 * 60 * 1000) * 1_000_000n;
    const daysLeftFactor = Math.max(1, Math.min(data.daysToExam, 60)) / 60;
    const allocated = Math.min(
      Math.max(
        Math.ceil((data.difficulty * data.weaknessScore * daysLeftFactor) / 10),
        1,
      ),
      6,
    );
    try {
      await updateSubject({
        name: editSubject.name,
        difficulty: BigInt(data.difficulty),
        weaknessScore: BigInt(data.weaknessScore),
        targetExamDate: examDate,
        dailyAllocatedHours: BigInt(allocated),
      });
      toast.success("Subject updated!");
      setEditSubject(null);
    } catch {
      toast.error("Failed to update subject");
    }
  }

  async function handleDelete(name: string) {
    setDeletingId(name);
    try {
      await deleteSubject(name);
      toast.success("Subject removed");
    } catch {
      toast.error("Failed to delete subject");
    } finally {
      setDeletingId(null);
    }
  }

  async function loadSampleSubjects() {
    try {
      await Promise.all(
        SAMPLE_SUBJECTS.map((s) =>
          addSubject({
            name: s.name,
            difficulty: BigInt(s.difficulty),
            weaknessScore: BigInt(s.weaknessScore),
            targetExamDate:
              BigInt(Date.now() + s.daysToExam * 24 * 60 * 60 * 1000) *
              1_000_000n,
            dailyAllocatedHours: BigInt(
              Math.max(1, Math.ceil((s.difficulty * s.weaknessScore) / 15)),
            ),
          }),
        ),
      );
      addXP(
        "Loaded sample subjects",
        XP_VALUES.ADD_SUBJECT * SAMPLE_SUBJECTS.length,
      );
      toast.success("Sample subjects loaded!");
    } catch {
      toast.error("Failed to load samples");
    }
  }

  return (
    <div className="px-4 py-5 space-y-4">
      {/* Add Button */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogTrigger asChild>
          <Button
            className="w-full glow-purple font-semibold"
            data-ocid="subject.open_modal_button"
          >
            <Plus size={16} className="mr-2" />
            Add New Subject
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-sm mx-auto" data-ocid="subject.dialog">
          <DialogHeader>
            <DialogTitle className="font-display">Add Subject</DialogTitle>
          </DialogHeader>
          <SubjectForm
            onSubmit={handleAdd}
            onCancel={() => setAddDialogOpen(false)}
            isLoading={isAdding}
            submitLabel="Add Subject"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={!!editSubject}
        onOpenChange={(open) => !open && setEditSubject(null)}
      >
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle className="font-display">
              Edit {editSubject?.name}
            </DialogTitle>
          </DialogHeader>
          {editSubject && (
            <SubjectForm
              initial={{
                name: editSubject.name,
                difficulty: Number(editSubject.difficulty),
                weaknessScore: Number(editSubject.weaknessScore),
                daysToExam: Math.max(
                  1,
                  Math.ceil(
                    (Number(editSubject.targetExamDate) / 1_000_000 -
                      Date.now()) /
                      (1000 * 60 * 60 * 24),
                  ),
                ),
              }}
              onSubmit={handleUpdate}
              onCancel={() => setEditSubject(null)}
              isLoading={isUpdating}
              submitLabel="Update Subject"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Subject List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div
          className="glass rounded-2xl p-6 text-center space-y-4"
          data-ocid="subject.empty_state"
        >
          <div className="text-5xl">📚</div>
          <div>
            <p className="font-semibold font-display">No subjects yet</p>
            <p className="text-sm text-muted-foreground">
              Add your exam subjects to get started
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadSampleSubjects}
            disabled={isAdding}
          >
            {isAdding && <Loader2 size={14} className="animate-spin mr-2" />}
            Load Sample Subjects
          </Button>
        </div>
      ) : (
        <AnimatePresence>
          {subjects.map((subject, idx) => (
            <SubjectCard
              key={subject.name}
              subject={subject}
              onDelete={handleDelete}
              onEdit={setEditSubject}
              isDeleting={deletingId === subject.name}
              index={idx}
            />
          ))}
        </AnimatePresence>
      )}
    </div>
  );
}
