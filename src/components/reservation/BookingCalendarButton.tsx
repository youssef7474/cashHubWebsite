"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import {
  getBarberUi,
  getBookingCalendarRange,
  isCalendarDateBookable,
} from "@/themes/barber/ui";

type BookingCalendarButtonProps = {
  locale: Locale;
  workingDays?: string[] | null;
  /** Called with "YYYY-MM-DD" once an open day in range is picked. */
  onPick: (dateISO: string) => void;
  /** The day picked now (shown selected in the calendar). */
  value?: string | null;
  /** Theme look for the button (border / colours / radius). */
  className?: string;
};

function toISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Booking calendar (shop.bookingCalendar): a big "pick another day" button
 * that opens our own month calendar (not the phone's date input — iPhone
 * ignores min/max there). Past days, days after 2 months and days the shop
 * is closed are greyed out and can't be tapped.
 */
export function BookingCalendarButton({
  locale,
  workingDays,
  onPick,
  value,
  className,
}: BookingCalendarButtonProps) {
  const ui = getBarberUi(locale);
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-3.5 text-sm font-semibold transition-colors",
          className,
        )}
      >
        <CalendarIcon className="h-5 w-5 shrink-0" />
        <span>{ui.pickOtherDay}</span>
      </button>

      {open && typeof document !== "undefined" ? createPortal(
        <CalendarPopup
          locale={locale}
          workingDays={workingDays}
          value={value ?? null}
          title={ui.pickOtherDay}
          onClose={() => setOpen(false)}
          onPick={(iso) => {
            setOpen(false);
            onPick(iso);
          }}
        />,
        document.body,
      )
      : null}
    </div>
  );
}

function CalendarPopup({
  locale,
  workingDays,
  value,
  title,
  onClose,
  onPick,
}: {
  locale: Locale;
  workingDays?: string[] | null;
  value: string | null;
  title: string;
  onClose: () => void;
  onPick: (iso: string) => void;
}) {
  const isAr = locale === "ar";
  const intlLocale = isAr ? "ar-EG" : "en-GB";
  const { minISO, maxISO } = getBookingCalendarRange();
  const minMonth = minISO.slice(0, 7);
  const maxMonth = maxISO.slice(0, 7);

  // Month on screen, as [year, monthIndex]. Starts on the picked day's month.
  const [view, setView] = useState<[number, number]>(() => {
    const start = value && value >= minISO && value <= maxISO ? value : minISO;
    return [Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1];
  });
  const [year, month] = view;
  const viewMonth = `${year}-${String(month + 1).padStart(2, "0")}`;

  // Close with Escape; stop the page scrolling behind the popup.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Week starts Saturday in Arabic, Sunday in English.
  const weekStart = isAr ? 6 : 0;
  const weekdayNames = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: "short" });
    // 2023-01-01 was a Sunday.
    return Array.from({ length: 7 }, (_, i) =>
      fmt.format(new Date(2023, 0, 1 + ((weekStart + i) % 7))),
    );
  }, [intlLocale, weekStart]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const lead = (firstDay - weekStart + 7) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: Array<number | null> = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    return list;
  }, [year, month, weekStart]);

  const monthLabel = new Intl.DateTimeFormat(intlLocale, {
    month: "long",
    year: "numeric",
    numberingSystem: "latn",
  }).format(new Date(year, month, 1));

  const canPrev = viewMonth > minMonth;
  const canNext = viewMonth < maxMonth;
  const goMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setView([d.getFullYear(), d.getMonth()]);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="w-full max-w-sm rounded-3xl bg-white p-4 text-neutral-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => goMonth(-1)}
            disabled={!canPrev}
            aria-label="previous month"
            className="flex h-10 w-10 items-center justify-center rounded-full text-2xl hover:bg-neutral-100 disabled:opacity-25"
          >
            {isAr ? "›" : "‹"}
          </button>
          <span className="text-base font-bold">{monthLabel}</span>
          <button
            type="button"
            onClick={() => goMonth(1)}
            disabled={!canNext}
            aria-label="next month"
            className="flex h-10 w-10 items-center justify-center rounded-full text-2xl hover:bg-neutral-100 disabled:opacity-25"
          >
            {isAr ? "‹" : "›"}
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-neutral-500">
          {weekdayNames.map((name) => (
            <span key={name} className="py-1">
              {name}
            </span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <span key={`e${i}`} />;
            const iso = toISO(year, month, day);
            const bookable = isCalendarDateBookable(iso, workingDays);
            const selected = iso === value;
            const isToday = iso === minISO;
            return (
              <button
                key={iso}
                type="button"
                disabled={!bookable}
                onClick={() => onPick(iso)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-xl text-sm font-semibold transition-colors",
                  !bookable
                    ? "cursor-not-allowed text-neutral-300 line-through"
                    : selected
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-900 hover:bg-neutral-200",
                  isToday && !selected && bookable && "ring-2 ring-neutral-900",
                )}
              >
                {day}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-2xl bg-neutral-100 py-3 text-sm font-bold hover:bg-neutral-200"
        >
          {isAr ? "إغلاق" : "Close"}
        </button>
      </div>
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
