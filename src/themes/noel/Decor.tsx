import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Fixed pseudo-random numbers (no Math.random) so the server and the
 * browser render the same snowflakes — no hydration mismatch.
 */
function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  // Two decimals: Math.sin's last digits can differ between server and browser.
  return Math.round((x - Math.floor(x)) * 100) / 100;
}

/** Round to whole units so style strings match on server and browser. */
const r = (n: number) => Math.round(n);

const FLAKES = Array.from({ length: 42 }, (_, i) => ({
  left: r(seeded(i, 1) * 100),
  size: r(2 + seeded(i, 2) * 4),
  duration: r(9 + seeded(i, 3) * 12),
  delay: -r(seeded(i, 4) * 20),
  drift: r((seeded(i, 5) - 0.5) * 80),
  opacity: Math.round((0.35 + seeded(i, 6) * 0.55) * 10) / 10,
}));

/** Gentle falling snow over a section (hidden for reduced motion). */
export function NoelSnow({ className }: { className?: string }) {
  return (
    <div className={cn("noel-snow", className)} aria-hidden>
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="noel-flake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

const BULB_COLORS = ["#e2b84b", "#c8323b", "#3fbf7f", "#5aa9e6", "#f1d688"];

/** A string of twinkling holiday lights. */
export function NoelLights({ count = 18, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("noel-lights", className)} aria-hidden dir="ltr">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="noel-bulb"
          style={{
            color: BULB_COLORS[i % BULB_COLORS.length],
            animationDelay: `${(i % 5) * 0.45}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Simple line-art tree (gold) for the hero / footer. */
export function NoelTree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden fill="none">
      <path
        d="M60 14 L28 64 H44 L18 104 H40 L10 136 H110 L80 104 H102 L76 64 H92 Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M52 136 V148 H68 V136" stroke="currentColor" strokeWidth="3" />
      <path
        d="M60 0 L63 7 L70 7 L64.5 11.5 L66.5 18.5 L60 14.5 L53.5 18.5 L55.5 11.5 L50 7 L57 7 Z"
        fill="currentColor"
      />
      <circle cx="48" cy="80" r="4" fill="#c8323b" />
      <circle cx="74" cy="92" r="4" fill="#ffffff" />
      <circle cx="40" cy="118" r="4" fill="#ffffff" />
      <circle cx="82" cy="122" r="4" fill="#c8323b" />
      <circle cx="62" cy="50" r="3.5" fill="#c8323b" />
    </svg>
  );
}
