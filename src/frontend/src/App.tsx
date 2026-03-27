import { Toaster } from "@/components/ui/sonner";
import { useEffect, useState } from "react";
import AnalyticsScreen from "./components/AnalyticsScreen";
import BottomNav from "./components/BottomNav";
import CalendarScreen from "./components/CalendarScreen";
import ChatScreen from "./components/ChatScreen";
import Dashboard from "./components/Dashboard";
import FlashcardScreen from "./components/FlashcardScreen";
import MoreScreen from "./components/MoreScreen";
import OnboardingFlow from "./components/OnboardingFlow";
import { applyTheme, getTheme } from "./utils/themeStore";

export type Screen =
  | "home"
  | "chat"
  | "analytics"
  | "calendar"
  | "more"
  | "flashcards";

const ONBOARDING_KEY = "smartstudy_onboarding_complete";

export default function App() {
  const [activeScreen, setActiveScreen] = useState<Screen>("home");
  const [localOnboardingDone, setLocalOnboardingDone] = useState<boolean>(
    () => localStorage.getItem(ONBOARDING_KEY) === "true",
  );

  // Apply saved theme on load
  useEffect(() => {
    applyTheme(getTheme());
  }, []);

  // Listen for theme changes
  useEffect(() => {
    const handler = () => applyTheme(getTheme());
    window.addEventListener("ss_theme_change", handler);
    return () => window.removeEventListener("ss_theme_change", handler);
  }, []);

  function handleOnboardingComplete() {
    localStorage.setItem(ONBOARDING_KEY, "true");
    setLocalOnboardingDone(true);
  }

  if (!localOnboardingDone) {
    return (
      <>
        <OnboardingFlow onComplete={handleOnboardingComplete} />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col relative">
      {/* Grid background texture */}
      <div className="fixed inset-0 grid-bg opacity-30 pointer-events-none" />

      {/* Main content */}
      <main className="flex-1 pb-safe overflow-y-auto relative z-10">
        {activeScreen === "home" && <Dashboard onNavigate={setActiveScreen} />}
        {activeScreen === "chat" && <ChatScreen />}
        {activeScreen === "analytics" && <AnalyticsScreen />}
        {activeScreen === "calendar" && <CalendarScreen />}
        {activeScreen === "more" && <MoreScreen />}
        {activeScreen === "flashcards" && <FlashcardScreen />}
      </main>

      {/* Bottom Navigation */}
      <BottomNav active={activeScreen} onNavigate={setActiveScreen} />

      <Toaster richColors position="top-center" />
    </div>
  );
}
