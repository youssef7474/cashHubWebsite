"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { BookingPause } from "@/lib/shops/types";
import { cn } from "@/lib/utils/cn";
import {
  getBarberUi,
  getBookingCalendarRange,
  isBookingPausedOn,
  isCalendarDateBookable,
} from "@/themes/barber/ui";

type BookingCalendarButtonProps = {
  locale: Locale;
  workingDays?: string[] | null;
  /** Stop-bookings days (shop.bookingPause): refused with their own message. */
  pause?: BookingPause | null;
  /** Called with "YYYY-MM-DD" once an open day in range is picked. */
  onPick: (dateISO: string) => void;
  /** The day picked now (keeps the calendar on it when reopened). */
  value?: string | null;
  /** Theme look for the button (border / colours / radius). */
  className?: string;
};

/**
 * Booking calendar (shop.bookingCalendar): a big "pick another day" button.
 * A see-through date input covers it, so tapping opens the phone's own
 * calendar everywhere (iPhone too). Days from today up to 2 months ahead;
 * a closed day shows a short message instead of being picked.
 */
export function BookingCalendarButton({
  locale,
  workingDays,
  pause,
  onPick,
  value,
  className,
}: BookingCalendarButtonProps) {
  const ui = getBarberUi(locale);
  const [notice, setNotice] = useState<"closed" | "paused" | null>(null);
  const { minISO, maxISO } = getBookingCalendarRange();

  return (
    <div className="mt-3">
      <label
        className={cn(
          "relative flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-3.5 text-sm font-semibold transition-colors",
          className ?? "border-current/30 hover:bg-black/5",
        )}
      >
        <CalendarIcon className="h-5 w-5 shrink-0" />
        <span>{ui.pickOtherDay}</span>
        <input
          type="date"
          min={minISO}
          max={maxISO}
          value={value ?? ""}
          aria-label={ui.pickOtherDay}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          onClick={(event) => {
            // Desktop browsers: open the calendar on click, not just the icon.
            try {
              event.currentTarget.showPicker?.();
            } catch {
              /* not supported — the native input still works */
            }
          }}
          onChange={(event) => {
            const iso = event.target.value;
            if (!iso) return;
            if (isBookingPausedOn(iso, pause)) {
              setNotice("paused");
              return;
            }
            if (!isCalendarDateBookable(iso, workingDays)) {
              setNotice("closed");
              return;
            }
            setNotice(null);
            onPick(iso);
          }}
        />
      </label>
      {notice ? (
        <p className="mt-2 text-center text-sm font-medium text-red-600">
          {notice === "paused" ? ui.pickOtherDayPaused : ui.pickOtherDayClosed}
        </p>
      ) : null}
    </div>
  );
}

function CalendarIcon({ className }: { className?: string }) {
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
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
