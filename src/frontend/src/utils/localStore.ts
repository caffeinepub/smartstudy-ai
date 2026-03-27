import type { DailyLog, StudySession, Subject, UserProfile } from "../backend";

// ─── BigInt serialization ─────────────────────────────────────────────────────

function replacer(_key: string, value: unknown) {
  if (typeof value === "bigint") return { __bigint__: value.toString() };
  return value;
}

function reviver(_key: string, value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "__bigint__" in value &&
    typeof (value as Record<string, unknown>).__bigint__ === "string"
  ) {
    return BigInt((value as { __bigint__: string }).__bigint__);
  }
  return value;
}

function serialize(data: unknown): string {
  return JSON.stringify(data, replacer);
}

function deserialize<T>(json: string): T {
  return JSON.parse(json, reviver) as T;
}

// ─── Storage Keys ─────────────────────────────────────────────────────────────

const KEYS = {
  subjects: "ss_subjects",
  logs: "ss_logs",
  sessions: "ss_sessions",
  profile: "ss_profile",
} as const;

// ─── Subjects ─────────────────────────────────────────────────────────────────

export function getSubjects(): Subject[] {
  try {
    const raw = localStorage.getItem(KEYS.subjects);
    if (!raw) return [];
    return deserialize<Subject[]>(raw);
  } catch {
    return [];
  }
}

export function saveSubject(subject: Subject): void {
  const subjects = getSubjects();
  const idx = subjects.findIndex((s) => s.name === subject.name);
  if (idx >= 0) {
    subjects[idx] = subject;
  } else {
    subjects.push(subject);
  }
  localStorage.setItem(KEYS.subjects, serialize(subjects));
}

export function deleteSubject(name: string): void {
  const subjects = getSubjects().filter((s) => s.name !== name);
  localStorage.setItem(KEYS.subjects, serialize(subjects));
  // Also remove logs for this subject
  const allLogs = getRawLogs();
  delete allLogs[name];
  localStorage.setItem(KEYS.logs, serialize(allLogs));
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

function getRawLogs(): Record<string, DailyLog[]> {
  try {
    const raw = localStorage.getItem(KEYS.logs);
    if (!raw) return {};
    return deserialize<Record<string, DailyLog[]>>(raw);
  } catch {
    return {};
  }
}

export function getSubjectLogs(subjectId: string): DailyLog[] {
  const allLogs = getRawLogs();
  return allLogs[subjectId] ?? [];
}

export function getAllLogs(): DailyLog[] {
  const allLogs = getRawLogs();
  return Object.values(allLogs).flat();
}

export function addLog(subjectId: string, log: DailyLog): void {
  const allLogs = getRawLogs();
  if (!allLogs[subjectId]) {
    allLogs[subjectId] = [];
  }
  allLogs[subjectId].push(log);
  localStorage.setItem(KEYS.logs, serialize(allLogs));
}

// ─── Study Sessions ───────────────────────────────────────────────────────────

export function getStudySessions(): StudySession[] {
  try {
    const raw = localStorage.getItem(KEYS.sessions);
    if (!raw) return [];
    return deserialize<StudySession[]>(raw);
  } catch {
    return [];
  }
}

export function addStudySession(session: StudySession): void {
  const sessions = getStudySessions();
  sessions.push(session);
  localStorage.setItem(KEYS.sessions, serialize(sessions));
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export function getProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.profile);
    if (!raw) return null;
    return deserialize<UserProfile>(raw);
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(KEYS.profile, serialize(profile));
}

// ─── Adaptive Time Allocation ─────────────────────────────────────────────────

export function getAdaptiveTimeAllocation(): Array<[string, bigint]> {
  const subjects = getSubjects();
  return subjects.map(
    (s) => [s.name, s.dailyAllocatedHours] as [string, bigint],
  );
}
