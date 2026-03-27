import Map "mo:core/Map";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import List "mo:core/List";

actor {
  // Types
  type LearningStyle = {
    #visual;
    #practice;
    #theory;
  };

  type StudyTimePreference = {
    #morning;
    #night;
  };

  type DistractionLevel = {
    #low;
    #medium;
    #high;
  };

  type SubjectDifficulty = Nat; // 1-10
  type WeaknessScore = Nat; // 1-10

  type UserProfile = {
    learningStyle : LearningStyle;
    studyTimePreference : StudyTimePreference;
    distractionLevel : DistractionLevel;
    streakCount : Nat;
    consecutiveDays : Nat;
    onboardingComplete : Bool;
  };

  type Subject = {
    name : Text;
    difficulty : SubjectDifficulty;
    weaknessScore : WeaknessScore;
    targetExamDate : Time.Time;
    dailyAllocatedHours : Nat;
  };

  type StudySessionType = {
    #study;
    #quickRevision;
    #deepRevision;
    #mockTest;
  };

  type DailyLog = {
    subjectId : Text;
    date : Time.Time;
    plannedHours : Nat;
    actualHours : Nat;
    completionPercent : Nat;
    mockTestScore : ?Nat;
  };

  type StudySession = {
    subjectId : Text;
    date : Time.Time;
    sessionType : StudySessionType;
    completed : Bool;
  };

  let users = Map.empty<Principal, UserProfile>();
  let subjects = Map.empty<Principal, Map.Map<Text, Subject>>();
  let dailyLogs = Map.empty<Principal, Map.Map<Text, List.List<DailyLog>>>();
  let studySessions = Map.empty<Principal, List.List<StudySession>>();

  // User Profile methods
  public shared ({ caller }) func saveUserProfile(profile : UserProfile) : async () {
    users.add(caller, profile);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    users.get(user);
  };

  // Subject methods
  public shared ({ caller }) func addSubject(subject : Subject) : async () {
    let userSubjects = switch (subjects.get(caller)) {
      case (?map) { map };
      case (null) { Map.empty<Text, Subject>() };
    };
    userSubjects.add(subject.name, subject);
    subjects.add(caller, userSubjects);
  };

  public query ({ caller }) func getSubjects(user : Principal) : async [Subject] {
    switch (subjects.get(user)) {
      case (?map) { map.values().toArray() };
      case (null) { [] };
    };
  };

  public query ({ caller }) func getSubject(user : Principal, subjectId : Text) : async Subject {
    switch (subjects.get(user)) {
      case (null) { Runtime.trap("Invalid user: Profile does not exist!") };
      case (?userSubjects) {
        switch (userSubjects.get(subjectId)) {
          case (null) { Runtime.trap("Invalid subject id: Subject does not exist for user!") };
          case (?subject) { subject };
        };
      };
    };
  };

  public shared ({ caller }) func updateSubject(subject : Subject) : async () {
    switch (subjects.get(caller)) {
      case (null) { Runtime.trap("Invalid user: Profile does not exist!") };
      case (?userSubjects) {
        userSubjects.add(subject.name, subject);
      };
    };
  };

  public shared ({ caller }) func deleteSubject(subjectId : Text) : async () {
    switch (subjects.get(caller)) {
      case (null) { Runtime.trap("Invalid user: Profile does not exist!") };
      case (?userSubjects) {
        userSubjects.remove(subjectId);
      };
    };
  };

  // Daily Log methods
  public shared ({ caller }) func logDailyStudy(subjectId : Text, log : DailyLog) : async () {
    let userDailyLogs = switch (dailyLogs.get(caller)) {
      case (?map) { map };
      case (null) { Map.empty<Text, List.List<DailyLog>>() };
    };

    let subjectLogs = switch (userDailyLogs.get(subjectId)) {
      case (?logs) {
        logs.add(log);
        logs;
      };
      case (null) {
        let newLogs = List.empty<DailyLog>();
        newLogs.add(log);
        newLogs;
      };
    };

    userDailyLogs.add(subjectId, subjectLogs);
    dailyLogs.add(caller, userDailyLogs);
  };

  // Get logs for a specific subject
  public query ({ caller }) func getSubjectLogs(user : Principal, subjectId : Text) : async [DailyLog] {
    switch (dailyLogs.get(user)) {
      case (null) { Runtime.trap("Invalid user") };
      case (?userLogs) {
        switch (userLogs.get(subjectId)) {
          case (null) { Runtime.trap("Invalid subject") };
          case (?logs) { logs.toArray() };
        };
      };
    };
  };

  // Study Session
  public shared ({ caller }) func addStudySession(session : StudySession) : async () {
    switch (studySessions.get(caller)) {
      case (null) { Runtime.trap("Invalid user") };
      case (?userSessions) {
        userSessions.add(session);
      };
    };
  };

  public query ({ caller }) func getStudySessions(user : Principal) : async [StudySession] {
    switch (studySessions.get(user)) {
      case (null) { [] };
      case (?logs) { logs.toArray() };
    };
  };

  // Adaptive time allocation
  public query ({ caller }) func getAdaptiveTimeAllocation() : async [(Text, Nat)] {
    [("", 0)];
  };
};
