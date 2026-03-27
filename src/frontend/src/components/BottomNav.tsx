import {
  BarChart3,
  BookMarked,
  CalendarDays,
  Grid3X3,
  Home,
  MessageCircle,
} from "lucide-react";
import { motion } from "motion/react";
import type { Screen } from "../App";

interface BottomNavProps {
  active: Screen;
  onNavigate: (screen: Screen) => void;
}

const navItems: Array<{ id: Screen; label: string; icon: React.ElementType }> =
  [
    { id: "home", label: "Home", icon: Home },
    { id: "chat", label: "Chat", icon: MessageCircle },
    { id: "flashcards", label: "Cards", icon: BookMarked },
    { id: "analytics", label: "Stats", icon: BarChart3 },
    { id: "calendar", label: "Calendar", icon: CalendarDays },
    { id: "more", label: "More", icon: Grid3X3 },
  ];

export default function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bottom-nav"
      aria-label="Main navigation"
    >
      <div className="glass border-t border-border/60 px-1 pt-1.5 pb-2">
        <div className="flex items-center justify-around max-w-md mx-auto">
          {navItems.map(({ id, label, icon: Icon }) => {
            const isActive = active === id;
            return (
              <button
                type="button"
                key={id}
                onClick={() => onNavigate(id)}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl transition-colors relative min-w-[40px] min-h-[44px] justify-center"
                data-ocid={`nav.${id}.link`}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 rounded-xl bg-primary/15"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon
                  size={18}
                  className={`transition-colors relative z-10 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span
                  className={`text-[9px] font-medium transition-colors relative z-10 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
