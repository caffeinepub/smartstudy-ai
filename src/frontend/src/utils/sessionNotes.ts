// ─── Session Notes (stored separately from DailyLog backend type) ─────────────

export interface SessionNote {
  subjectId: string;
  timestamp: number;
  note: string;
}

const NOTES_KEY = "ss_session_notes";

export function getAllNotes(): SessionNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? (JSON.parse(raw) as SessionNote[]) : [];
  } catch {
    return [];
  }
}

export function addSessionNote(subjectId: string, note: string): void {
  if (!note.trim()) return;
  const notes = getAllNotes();
  notes.push({ subjectId, timestamp: Date.now(), note: note.trim() });
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

export function getSubjectNotes(subjectId: string): SessionNote[] {
  return getAllNotes()
    .filter((n) => n.subjectId === subjectId)
    .sort((a, b) => b.timestamp - a.timestamp);
}
