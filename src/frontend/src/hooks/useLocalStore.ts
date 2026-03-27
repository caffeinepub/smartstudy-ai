import { useCallback, useEffect, useState } from "react";
import {
  DistractionLevel,
  LearningStyle,
  StudyTimePreference,
} from "../backend";
import type { DailyLog, StudySession, Subject, UserProfile } from "../backend";
import {
  addLog,
  addStudySession,
  deleteSubject as deleteSubjectStore,
  getAdaptiveTimeAllocation,
  getAllLogs,
  getProfile,
  getStudySessions,
  getSubjectLogs,
  getSubjects,
  saveProfile,
  saveSubject,
} from "../utils/localStore";
import { calcStreak as calcStreakFromLogs } from "../utils/studyUtils";

// ─── Simple event bus via window custom events ────────────────────────────────

type StoreKey = "subjects" | "logs" | "sessions" | "profile" | "adaptive";

function notifyStore(key: StoreKey) {
  window.dispatchEvent(new CustomEvent(`ss_store_${key}`));
}

function useStoreSubscription(key: StoreKey, callback: () => void) {
  useEffect(() => {
    const handler = () => callback();
    window.addEventListener(`ss_store_${key}`, handler);
    return () => window.removeEventListener(`ss_store_${key}`, handler);
  }, [key, callback]);
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export function useUserProfile(): {
  data: UserProfile | null;
  isLoading: boolean;
} {
  const [data, setData] = useState<UserProfile | null>(() => getProfile());

  const reload = useCallback(() => setData(getProfile()), []);
  useStoreSubscription("profile", reload);

  return { data, isLoading: false };
}

export function useSaveUserProfile(): {
  mutateAsync: (profile: UserProfile) => Promise<void>;
  isPending: boolean;
} {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (profile: UserProfile) => {
    setIsPending(true);
    try {
      saveProfile(profile);
      notifyStore("profile");
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

// ─── Subjects ─────────────────────────────────────────────────────────────────

export function useSubjects(): { data: Subject[]; isLoading: boolean } {
  const [data, setData] = useState<Subject[]>(() => getSubjects());

  const reload = useCallback(() => setData(getSubjects()), []);
  useStoreSubscription("subjects", reload);

  return { data, isLoading: false };
}

export function useAddSubject(): {
  mutateAsync: (subject: Subject) => Promise<void>;
  isPending: boolean;
} {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (subject: Subject) => {
    setIsPending(true);
    try {
      saveSubject(subject);
      notifyStore("subjects");
      notifyStore("adaptive");
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useUpdateSubject(): {
  mutateAsync: (subject: Subject) => Promise<void>;
  isPending: boolean;
} {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (subject: Subject) => {
    setIsPending(true);
    try {
      saveSubject(subject);
      notifyStore("subjects");
      notifyStore("adaptive");
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useDeleteSubject(): {
  mutateAsync: (name: string) => Promise<void>;
} {
  const mutateAsync = useCallback(async (name: string) => {
    deleteSubjectStore(name);
    notifyStore("subjects");
    notifyStore("logs");
    notifyStore("adaptive");
  }, []);

  return { mutateAsync };
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

export function useSubjectLogs(subjectId: string | null): {
  data: DailyLog[];
  isLoading: boolean;
} {
  const [data, setData] = useState<DailyLog[]>(() =>
    subjectId ? getSubjectLogs(subjectId) : [],
  );

  const reload = useCallback(
    () => setData(subjectId ? getSubjectLogs(subjectId) : []),
    [subjectId],
  );
  useStoreSubscription("logs", reload);

  // Re-read when subjectId changes
  useEffect(() => {
    setData(subjectId ? getSubjectLogs(subjectId) : []);
  }, [subjectId]);

  return { data, isLoading: false };
}

export function useAllLogs(): { data: DailyLog[]; isLoading: boolean } {
  const [data, setData] = useState<DailyLog[]>(() => getAllLogs());

  const reload = useCallback(() => setData(getAllLogs()), []);
  useStoreSubscription("logs", reload);

  return { data, isLoading: false };
}

export function useLogDailyStudy(): {
  mutateAsync: (args: { subjectId: string; log: DailyLog }) => Promise<void>;
  isPending: boolean;
} {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async ({ subjectId, log }: { subjectId: string; log: DailyLog }) => {
      setIsPending(true);
      try {
        addLog(subjectId, log);
        // Update streak in profile
        const allLogsAfter = getAllLogs();
        const streak = calcStreakFromLogs(allLogsAfter);
        const profile = getProfile();
        saveProfile({
          learningStyle: profile?.learningStyle ?? LearningStyle.theory,
          onboardingComplete: profile?.onboardingComplete ?? true,
          studyTimePreference:
            profile?.studyTimePreference ?? StudyTimePreference.morning,
          distractionLevel:
            profile?.distractionLevel ?? DistractionLevel.medium,
          consecutiveDays: BigInt(streak),
          streakCount: BigInt(streak),
        });
        notifyStore("logs");
        notifyStore("profile");
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return { mutateAsync, isPending };
}

// ─── Study Sessions ───────────────────────────────────────────────────────────

export function useStudySessions(): {
  data: StudySession[];
  isLoading: boolean;
} {
  const [data, setData] = useState<StudySession[]>(() => getStudySessions());

  const reload = useCallback(() => setData(getStudySessions()), []);
  useStoreSubscription("sessions", reload);

  return { data, isLoading: false };
}

export function useAddStudySession(): {
  mutateAsync: (session: StudySession) => Promise<void>;
  isPending: boolean;
} {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (session: StudySession) => {
    setIsPending(true);
    try {
      addStudySession(session);
      notifyStore("sessions");
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

// ─── Adaptive Time Allocation ─────────────────────────────────────────────────

export function useAdaptiveTimeAllocation(): {
  data: Array<[string, bigint]>;
  isLoading: boolean;
} {
  const [data, setData] = useState<Array<[string, bigint]>>(() =>
    getAdaptiveTimeAllocation(),
  );

  const reload = useCallback(() => setData(getAdaptiveTimeAllocation()), []);
  useStoreSubscription("adaptive", reload);
  useStoreSubscription("subjects", reload);

  return { data, isLoading: false };
}
