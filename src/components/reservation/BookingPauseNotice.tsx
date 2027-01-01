"use client";

import type { Locale } from "@/lib/i18n";
import type { BookingPause } from "@/lib/shops/types";
import { cn } from "@/lib/utils/cn";
import {
  formatPauseDate,
  getActiveBookingPause,
  getBarberUi,
} from "@/themes/barber/ui";

type BookingPauseNoticeProps = {
  locale: Locale;
  pause?: BookingPause | null;
  /** Theme look (border / colours / radius). */
  className?: string;
};

/**
 * Stop bookings (shop.bookingPause): "booking is stopped from … to …",
 * shown above the day buttons while those days are today or still coming.
 * Uses the theme's text colour (currentColor) so it fits every theme.
 */
export function BookingPauseNotice({
  locale,
  pause,
  className,
}: BookingPauseNoticeProps) {
  const active = getActiveBookingPause(pause);
  if (!active) return null;
  const ui = getBarberUi(locale);

  return (
    <div
      role="status"
      className={cn(
        "mt-4 flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5",
        className ?? "border-current/30 bg-current/5",
      )}
    >
      <StopIcon className="mt-0.5 h-6 w-6 shrink-0" />
      <div className="min-w-0">
        <p className="text-base font-bold">{ui.pauseTitle}</p>
        <p className="mt-0.5 text-sm font-medium">
          {ui.pauseDays(
            formatPauseDate(active.from, locale),
            formatPauseDate(active.to, locale),
          )}
        </p>
        <p className="mt-0.5 text-sm opacity-75">{ui.pauseHint}</p>
      </div>
    </div>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </svg>
  );
}
