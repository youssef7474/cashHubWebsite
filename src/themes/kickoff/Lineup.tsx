"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/providers/LocaleProvider";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils/cn";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { isShopReservationFeatureEnabled, pickLocale } from "@/lib/shops/types";
import { ShopPaymentMethods } from "@/components/shop/ShopPaymentMethods";
import { hasTimeSlotEnded } from "@/lib/shops/time";
import { ReservationModal } from "@/components/reservation/ReservationModal";
import { useBookedSlots } from "@/components/reservation/useBookedSlots";
import { BookingCalendarButton } from "@/components/reservation/BookingCalendarButton";
import { BookingPauseNotice } from "@/components/reservation/BookingPauseNotice";
import {
  PickCheck,
  PickRow,
  PickedServicesBar,
  useServicePicks,
} from "@/components/reservation/servicePicks";
import {
  getBarberUi,
  getBookingDayOffset,
  getBookingDayOptions,
  getDefaultBookingDayOffset,
  type BookingDayOffset,
} from "@/themes/barber/ui";
import { getKickoffCopy } from "./Ticker";

type KickoffLineupProps = {
  shop: ShopWebsiteData;
};

/**
 * Lineup board: jersey-style service picks + scoreboard day/time confirm.
 */
export function KickoffLineup({ shop }: KickoffLineupProps) {
  const { locale } = useLocale();
  const ui = getBarberUi(locale);
  const ko = getKickoffCopy(locale);
  const canBook = isShopReservationFeatureEnabled(shop);
  // Booking calendar (shop.bookingCalendar): a day picked further than 3 days.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const calendarDate = shop.bookingCalendar ? pickedDate : null;
  const dayOptions = useMemo(
    () => getBookingDayOptions(locale, shop.workingDays, calendarDate, shop.bookingPause),
    [locale, shop.workingDays, calendarDate, shop.bookingPause],
  );
  // No booking → no availability lookups.
  const bookingDates = useMemo(
    () =>
      canBook ? dayOptions.filter((d) => d.isOpen).map((d) => d.dateISO) : [],
    [canBook, dayOptions],
  );
  const [categoryId, setCategoryId] = useState(shop.categories[0]?.id ?? "");
  const [dayOffset, setDayOffset] = useState<BookingDayOffset | null>(() =>
    getDefaultBookingDayOffset(dayOptions),
  );
  const [timeId, setTimeId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  // Customer picks services right on the list (shop.serviceChoice).
  const picks = useServicePicks(shop, canBook);

  const activeCategory =
    shop.categories.find((c) => c.id === categoryId) ?? shop.categories[0];
  const selectedDay = dayOptions.find(
    (d) => d.offset === dayOffset && d.isOpen,
  );
  const {
    bookedSlots,
    isLoading: slotsLoading,
    refresh: refreshBookedSlots,
  } = useBookedSlots(shop.id, bookingDates, selectedDay?.dateISO);

  const activeTimeId =
    timeId && !bookedSlots.has(timeId) ? timeId : null;

  const selectedTime = shop.timeSlots.find(
    (t) =>
      t.id === activeTimeId &&
      !hasTimeSlotEnded(t.id, dayOffset) &&
      !bookedSlots.has(t.id),
  );

  const canConfirm = Boolean(selectedDay && selectedTime);

  return (
    <section id="lineup" className="relative py-20 lg:py-28">
      <div className="kickoff-pitch-bg pointer-events-none absolute inset-0 opacity-20" />

      <div className="kickoff-shell relative">
        <Reveal>
          <div>
            <p className="kickoff-eyebrow">
              {canBook ? ui.bookBadge : ui.servicesBadge}
            </p>
            <h2 className="kickoff-display mt-3 text-5xl text-[var(--ko-white)] sm:text-6xl">
              {canBook ? ui.bookTitle : ui.servicesTitle}
            </h2>
            <p className="mt-3 max-w-md text-[var(--ko-muted)]">
              {canBook ? ui.bookSubtitle : ui.servicesSubtitle}
            </p>
          </div>
        </Reveal>

        <Reveal delay={50}>
          <div
            className="mt-10 flex flex-wrap gap-2"
            role="tablist"
            aria-label={ui.pickCategory}
          >
            {shop.categories.map((cat) => {
              const active = cat.id === activeCategory?.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryId(cat.id)}
                  className={cn(
                    "border px-4 py-2.5 text-[0.68rem] font-bold tracking-[0.14em] uppercase transition-colors",
                    active
                      ? "border-[var(--ko-pitch)] bg-[var(--ko-pitch)] text-[#04140a]"
                      : "border-[var(--ko-line)] text-[var(--ko-muted)] hover:border-[var(--ko-gold)] hover:text-[var(--ko-gold)]",
                  )}
                >
                  {pickLocale(cat.name, locale)}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div
            className={cn("min-w-0", canBook ? "lg:col-span-7" : "lg:col-span-12")}
          >
            <div className="mb-4">
              <p className="text-[0.65rem] font-bold tracking-[0.18em] text-[var(--ko-muted)] uppercase">
                {picks.enabled ? ui.pickServicesTapHint : ui.pickServiceHint}
              </p>
            </div>

            <ul
              className={cn(
                "grid auto-rows-fr gap-3 sm:grid-cols-2",
                !canBook && "lg:grid-cols-3",
              )}
            >
              {(activeCategory?.services ?? []).map((service, index) => {
                return (
                  <Reveal
                    key={service.id}
                    delay={Math.min(index * 40, 160)}
                    className="h-full"
                  >
                    <li className="h-full">
                      <PickRow
                        picks={picks}
                        serviceId={service.id}
                        as="article"
                        className="relative flex h-full min-h-[9.5rem] w-full flex-col gap-2 border border-[var(--ko-line)] bg-[var(--ko-panel)]/60 p-4 text-start"
                        pickableClassName="hover:border-[var(--ko-gold)]/60"
                        pickedClassName="border-[var(--ko-gold)] bg-[var(--ko-gold)]/10 hover:border-[var(--ko-gold)]"
                      >
                        <span className="kickoff-display absolute end-3 top-2 text-3xl text-[var(--ko-white)]/10">
                          {String(index + 10)}
                        </span>
                        <span className="flex items-center gap-2.5 pe-10">
                          {picks.enabled ? (
                            <PickCheck
                                  checked={picks.isPicked(service.id)}
                                  className="border-[var(--ko-line)]"
                                  checkedClassName="border-[var(--ko-gold)] bg-[var(--ko-gold)] text-black"
                                />
                          ) : null}
                          <span className="font-bold text-[var(--ko-white)]">
                            {pickLocale(service.name, locale)}
                          </span>
                        </span>
                        <span className="flex-1 text-sm leading-relaxed text-[var(--ko-muted)]">
                          {pickLocale(service.description, locale)}
                        </span>
                        {pickLocale(service.price, locale) ? (
                          <span className="mt-auto pt-1 font-mono text-sm font-bold text-[var(--ko-gold)]">
                            {pickLocale(service.price, locale)}
                          </span>
                        ) : null}
                      </PickRow>
                    </li>
                  </Reveal>
                );
              })}
            </ul>

            <PickedServicesBar
                picks={picks}
                locale={locale}
                currency={shop.currency}
                className="rounded-none bg-[var(--ko-gold)] text-black"
              />

            <Reveal delay={120}>
              <ShopPaymentMethods shop={shop} variant="kickoff" className="mt-8" />
            </Reveal>
          </div>

          {/* Scoreboard panel */}
          {canBook ? (
          <div className="min-w-0 lg:col-span-5">
            <Reveal delay={80}>
              <aside className="border-2 border-[var(--ko-gold)]/40 bg-[var(--ko-deep)] lg:sticky lg:top-28">
                <div className="flex items-center justify-between border-b border-[var(--ko-line)] bg-[var(--ko-gold)] px-4 py-3 text-[var(--ko-night)]">
                  <span className="text-[0.65rem] font-extrabold tracking-[0.2em] uppercase">
                    {ko.wc}
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-[0.65rem] font-bold tracking-[0.2em] text-[var(--ko-muted)] uppercase">
                    {ui.pickDay}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {dayOptions.map((day) => {
                      const active = dayOffset === day.offset;
                      return (
                        <button
                          key={day.offset}
                          type="button"
                          disabled={!day.isOpen}
                          onClick={() => {
                            if (!day.isOpen) return;
                            setDayOffset(day.offset);
                            setTimeId(null);
                          }}
                          className={cn(
                            "flex flex-col items-center gap-1 border px-1 py-3 transition-colors",
                            !day.isOpen
                              ? "cursor-not-allowed border-[var(--ko-line)] text-[var(--ko-muted)] opacity-50"
                              : active
                              ? "border-[var(--ko-pitch)] bg-[var(--ko-pitch)] text-[#04140a]"
                              : "border-[var(--ko-line)] text-[var(--ko-soft)] hover:border-[var(--ko-gold)]",
                          )}
                        >
                          <span className="text-[0.62rem] font-bold tracking-wide uppercase">
                            {day.label}
                          </span>
                          <span className="text-[0.65rem] opacity-80">
                            {day.isOpen ? day.dateLabel : day.paused ? ui.dayPaused : ui.dayClosed}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <BookingPauseNotice locale={locale} pause={shop.bookingPause} />
                  {shop.bookingCalendar ? (
                    <BookingCalendarButton
                      locale={locale}
                      workingDays={shop.workingDays}
                      pause={shop.bookingPause}
                      value={calendarDate}
                      className="border-[var(--ko-line)] text-[var(--ko-soft)] hover:border-[var(--ko-gold)]"
                      onPick={(iso) => {
                        setPickedDate(iso);
                        setDayOffset(getBookingDayOffset(iso));
                        setTimeId(null);
                      }}
                    />
                  ) : null}

                  <p className="mt-7 text-[0.65rem] font-bold tracking-[0.2em] text-[var(--ko-muted)] uppercase">
                    {ui.pickTime}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {shop.timeSlots.map((slot) => {
                      const active = activeTimeId === slot.id;
                      const ended =
                        !selectedDay || hasTimeSlotEnded(slot.id, dayOffset);
                      const booked =
                        Boolean(selectedDay) && bookedSlots.has(slot.id);
                      const pending = Boolean(selectedDay) && slotsLoading;
                      const disabled =
                        !selectedDay || ended || booked || pending;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => setTimeId(slot.id)}
                          className={cn(
                            "flex flex-col items-center border px-2 py-2 text-sm font-semibold transition-colors",
                            booked
                              ? "cursor-not-allowed border-gray-600 bg-gray-800 text-gray-400"
                              : ended || pending
                              ? "cursor-not-allowed border-gray-700 bg-gray-800/40 text-gray-500"
                              : active
                              ? "border-[var(--ko-gold)] bg-[var(--ko-gold)] text-[var(--ko-night)]"
                              : "border-[var(--ko-line)] text-[var(--ko-soft)] hover:border-[var(--ko-pitch)]",
                          )}
                        >
                          {pickLocale(slot.label, locale)}
                          {booked ? (
                            <span className="text-[10px] font-semibold uppercase">
                              {ui.slotFullyBooked}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {canConfirm ? (
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="kickoff-btn kickoff-btn-pitch mt-6 w-full"
                      style={{ clipPath: "none" }}
                    >
                      {ui.confirmBooking}
                    </button>
                  ) : (
                    <p className="mt-6 text-center text-xs leading-relaxed text-[var(--ko-muted)]">
                      {ui.needServiceDayAndTime}
                    </p>
                  )}
                </div>
              </aside>
            </Reveal>
          </div>
          ) : null}
        </div>
      </div>

      {canBook && selectedDay && selectedTime ? (
        <ReservationModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onAvailabilityChanged={refreshBookedSlots}
          shopId={shop.id}
          workerChoice={shop.workerChoice}
          locale={locale}
          dayText={`${selectedDay.label} — ${selectedDay.dateLabel}`}
          dateISO={selectedDay.dateISO}
          timeText={pickLocale(selectedTime.label, locale)}
          time24={selectedTime.id}
          pickedServices={picks.picked}
          currency={shop.currency}
        />
      ) : null}
    </section>
  );
}
