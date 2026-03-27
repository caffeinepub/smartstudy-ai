import { useEffect, useRef, useState } from "react";

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
  animate?: boolean;
}

export default function ProgressRing({
  percentage,
  size = 80,
  strokeWidth = 8,
  color,
  label,
  sublabel,
  animate = true,
}: ProgressRingProps) {
  const [displayed, setDisplayed] = useState(animate ? 0 : percentage);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!animate) {
      setDisplayed(percentage);
      return;
    }
    timerRef.current = setTimeout(() => setDisplayed(percentage), 80);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [percentage, animate]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  const strokeColor =
    color ??
    (percentage >= 75
      ? "oklch(0.72 0.2 150)"
      : percentage >= 50
        ? "oklch(0.78 0.2 75)"
        : "oklch(0.65 0.22 27)");

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          width={size}
          height={size}
          role="img"
          aria-label={label ?? "Progress"}
        >
          <title>{label ?? "Progress"}</title>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/30"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.9s ease-in-out" }}
          />
        </svg>
        {label && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="font-bold font-mono text-foreground"
              style={{ fontSize: size * 0.18 }}
            >
              {Math.round(percentage)}%
            </span>
            {sublabel && (
              <span
                className="text-muted-foreground"
                style={{ fontSize: size * 0.12 }}
              >
                {sublabel}
              </span>
            )}
          </div>
        )}
      </div>
      {label && !sublabel && (
        <span className="text-xs text-muted-foreground text-center">
          {label}
        </span>
      )}
    </div>
  );
}
