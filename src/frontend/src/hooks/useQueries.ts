import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DailyLog, StudySession, Subject, UserProfile } from "../backend";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";

// ─── Profile ──────────────────────────────────────────────────────────────────

export function useUserProfile() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<UserProfile | null>({
    queryKey: ["userProfile", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return null;
      try {
        const result = await actor.getUserProfile(identity.getPrincipal());
        return result ?? null;
      } catch {
        return null;
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 5,
  });
}

export function useSaveUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not available");
      await actor.saveUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["userProfile", identity?.getPrincipal().toString()],
      });
    },
  });
}

// ─── Subjects ─────────────────────────────────────────────────────────────────

export function useSubjects() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Subject[]>({
    queryKey: ["subjects", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return [];
      try {
        return await actor.getSubjects(identity.getPrincipal());
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 2,
  });
}

export function useAddSubject() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async (subject: Subject) => {
      if (!actor) throw new Error("Actor not available");
      await actor.addSubject(subject);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["subjects", identity?.getPrincipal().toString()],
      });
    },
  });
}

export function useUpdateSubject() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async (subject: Subject) => {
      if (!actor) throw new Error("Actor not available");
      await actor.updateSubject(subject);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["subjects", identity?.getPrincipal().toString()],
      });
    },
  });
}

export function useDeleteSubject() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async (subjectId: string) => {
      if (!actor) throw new Error("Actor not available");
      await actor.deleteSubject(subjectId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["subjects", identity?.getPrincipal().toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
  });
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

export function useSubjectLogs(subjectId: string | null) {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<DailyLog[]>({
    queryKey: ["logs", subjectId, identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity || !subjectId) return [];
      try {
        return await actor.getSubjectLogs(identity.getPrincipal(), subjectId);
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching && !!subjectId,
    staleTime: 1000 * 60 * 2,
  });
}

export function useAllLogs() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();
  const { data: subjects = [] } = useSubjects();

  return useQuery<DailyLog[]>({
    queryKey: [
      "allLogs",
      identity?.getPrincipal().toString(),
      subjects.map((s) => s.name).join(","),
    ],
    queryFn: async () => {
      if (!actor || !identity || subjects.length === 0) return [];
      try {
        const logsArrays = await Promise.all(
          subjects.map((s) =>
            actor.getSubjectLogs(identity.getPrincipal(), s.name),
          ),
        );
        return logsArrays.flat();
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching && subjects.length > 0,
    staleTime: 1000 * 60 * 2,
  });
}

export function useLogDailyStudy() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async ({
      subjectId,
      log,
    }: { subjectId: string; log: DailyLog }) => {
      if (!actor) throw new Error("Actor not available");
      await actor.logDailyStudy(subjectId, log);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["logs"] });
      queryClient.invalidateQueries({ queryKey: ["allLogs"] });
      queryClient.invalidateQueries({
        queryKey: ["userProfile", identity?.getPrincipal().toString()],
      });
    },
  });
}

// ─── Study Sessions ────────────────────────────────────────────────────────────

export function useStudySessions() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<StudySession[]>({
    queryKey: ["studySessions", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return [];
      try {
        return await actor.getStudySessions(identity.getPrincipal());
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 2,
  });
}

export function useAddStudySession() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const { identity } = useInternetIdentity();

  return useMutation({
    mutationFn: async (session: StudySession) => {
      if (!actor) throw new Error("Actor not available");
      await actor.addStudySession(session);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["studySessions", identity?.getPrincipal().toString()],
      });
    },
  });
}

// ─── Adaptive Time Allocation ─────────────────────────────────────────────────

export function useAdaptiveTimeAllocation() {
  const { actor, isFetching } = useActor();

  return useQuery<Array<[string, bigint]>>({
    queryKey: ["adaptiveTime"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        return await actor.getAdaptiveTimeAllocation();
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 5,
  });
}
