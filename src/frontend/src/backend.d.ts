import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type WeaknessScore = bigint;
export interface UserProfile {
    learningStyle: LearningStyle;
    onboardingComplete: boolean;
    studyTimePreference: StudyTimePreference;
    distractionLevel: DistractionLevel;
    consecutiveDays: bigint;
    streakCount: bigint;
}
export type SubjectDifficulty = bigint;
export type Time = bigint;
export interface DailyLog {
    date: Time;
    mockTestScore?: bigint;
    plannedHours: bigint;
    completionPercent: bigint;
    actualHours: bigint;
    subjectId: string;
}
export interface StudySession {
    sessionType: StudySessionType;
    date: Time;
    completed: boolean;
    subjectId: string;
}
export interface Subject {
    difficulty: SubjectDifficulty;
    name: string;
    weaknessScore: WeaknessScore;
    targetExamDate: Time;
    dailyAllocatedHours: bigint;
}
export enum DistractionLevel {
    low = "low",
    high = "high",
    medium = "medium"
}
export enum LearningStyle {
    theory = "theory",
    practice = "practice",
    visual = "visual"
}
export enum StudySessionType {
    deepRevision = "deepRevision",
    study = "study",
    mockTest = "mockTest",
    quickRevision = "quickRevision"
}
export enum StudyTimePreference {
    morning = "morning",
    night = "night"
}
export interface backendInterface {
    addStudySession(session: StudySession): Promise<void>;
    addSubject(subject: Subject): Promise<void>;
    deleteSubject(subjectId: string): Promise<void>;
    getAdaptiveTimeAllocation(): Promise<Array<[string, bigint]>>;
    getStudySessions(user: Principal): Promise<Array<StudySession>>;
    getSubject(user: Principal, subjectId: string): Promise<Subject>;
    getSubjectLogs(user: Principal, subjectId: string): Promise<Array<DailyLog>>;
    getSubjects(user: Principal): Promise<Array<Subject>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    logDailyStudy(subjectId: string, log: DailyLog): Promise<void>;
    saveUserProfile(profile: UserProfile): Promise<void>;
    updateSubject(subject: Subject): Promise<void>;
}
