# SmartStudy AI – Version 6 Advancements

## Current State
Fully local (localStorage) React app with:
- Onboarding flow (3 questions → learning style classification)
- Dashboard with AI study plan section
- Subjects management
- Log Progress tab
- Pomodoro timer (auto-logs session on completion)
- Revision schedule (spaced repetition)
- Calendar view
- Analytics screen
- Chat screen (keyword-based chatbot)
- More/Settings screen
- Streak + focus score tracking
- YouTube links per subject

All data lives in localStorage via `src/frontend/src/utils/localStore.ts`.

## Requested Changes (Diff)

### Add
1. **Smarter chatbot** – intent detection with follow-up question state machine (greet, plan, predict, motivate, burnout, youtube, flashcard, progress, subject-specific)
2. **Burnout detection** – track last 3 days focus scores; if declining, show alert banner on Dashboard with rest day suggestion
3. **Dynamic difficulty adjustment** – when subject mock test scores improve 2x in a row, auto-lower difficulty by 1 level (hard→medium→easy) and notify user
4. **XP system** – earn XP for: logging a session (+20), completing revision (+30), 7-day streak (+100), adding subject (+10). Store in localStorage. Show XP bar in Dashboard header.
5. **Badges** – unlock badges: "First Session", "7-Day Streak", "Study Centurion" (100 hrs), "Subject Master" (5 subjects), "Consistent" (30-day streak), "Perfect Week" (all planned sessions done in a week). Store unlocked badges in localStorage. Show in a Badges section on Analytics or More screen.
6. **Local leaderboard** – personal milestone history table (date, milestone, XP earned). Show on a new Achievements tab in More screen or as a card on Analytics.
7. **Weekly summary card** – visual card on Analytics showing week's stats (total hours, sessions, XP earned, focus score avg, streak). Has a "Share / Screenshot" hint.
8. **Flashcard creator** – per subject: add front/back cards, quiz mode (flip card, mark known/unknown), progress shown as known/total. New screen accessible from subject detail or More.
9. **Session notes** – when logging progress, add an optional text note. Display notes history per subject in SubjectsTab.
10. **PDF export** – button in More/Settings: generates a PDF with AI study plan + full progress history using browser print/window.print() with a print-specific CSS layout.
11. **Dark/light mode toggle** – persist preference in localStorage. Toggle button in header/More screen. Apply via a `data-theme` attribute on `<html>` with CSS variables.
12. **Onboarding re-take** – button in More/Settings that clears onboarding data and navigates back to OnboardingFlow.
13. **Animated progress rings** – replace flat progress bars in Dashboard and Analytics with SVG circular progress rings using CSS stroke-dasharray animation.

### Modify
- `localStore.ts` – add XP, badges, flashcards, session notes, theme preference storage keys
- `Dashboard.tsx` – add XP bar, burnout alert banner, animated rings
- `AnalyticsScreen.tsx` – add weekly summary card, badges section, leaderboard card, animated rings
- `ChatScreen.tsx` – replace keyword matching with intent-based state machine chatbot
- `LogProgressTab.tsx` – add session notes field
- `SubjectsTab.tsx` – show notes history per subject; trigger difficulty auto-adjust
- `MoreScreen.tsx` – add dark/light toggle, onboarding re-take, PDF export button
- `App.tsx` – apply theme class, expose theme context

### Remove
- Nothing removed

## Implementation Plan
1. Extend `localStore.ts` with new storage keys: xp, badges, flashcards, notes, theme
2. Create `src/utils/xpSystem.ts` – XP award logic and badge unlock checks
3. Create `src/utils/burnoutDetection.ts` – last-3-days focus score trend check
4. Create `src/utils/pdfExport.ts` – print layout trigger utility
5. Create `src/components/FlashcardScreen.tsx` – full flashcard CRUD + quiz mode
6. Create `src/components/BadgesSection.tsx` – grid of earned/locked badges
7. Create `src/components/WeeklySummaryCard.tsx` – weekly stats card
8. Create `src/components/AchievementsTab.tsx` – leaderboard/milestone history
9. Create `src/components/ProgressRing.tsx` – reusable SVG animated ring
10. Update all existing components as described above
11. Wire dark mode via CSS variables in `index.css` and `App.tsx`
