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
import { getNoelCopy } from "./copy";

type NoelBookingProps = {
  shop: ShopWebsiteData;
};

/**
 * Booking board: service cards + a red-and-gold holiday day/time panel.
 */
export function NoelBooking({ shop }: NoelBookingProps) {
  const { locale } = useLocale();
  const ui = getBarberUi(locale);
  const nl = getNoelCopy(locale);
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
  // Customer picks the service (shop.serviceChoice): ticked on the list below.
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
    <section id="booking" className="relative py-20 lg:py-28">
      <div className="noel-pattern pointer-events-none absolute inset-0 opacity-20" />

      <div className="noel-shell relative">
        <Reveal>
          <div>
            <p className="noel-eyebrow">
              {canBook ? ui.bookBadge : ui.servicesBadge}
            </p>
            <h2 className="noel-display mt-3 text-5xl text-[var(--nl-snow)] sm:text-6xl">
              {canBook ? ui.bookTitle : ui.servicesTitle}
            </h2>
            <p className="mt-3 max-w-md text-[var(--nl-muted)]">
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
                      ? "border-[var(--nl-red)] bg-[var(--nl-red)] text-white"
                      : "border-[var(--nl-line)] text-[var(--nl-muted)] hover:border-[var(--nl-gold)] hover:text-[var(--nl-gold)]",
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
              <p className="text-[0.65rem] font-bold tracking-[0.18em] text-[var(--nl-muted)] uppercase">
                {ui.pickServiceHint}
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
                        className="relative flex h-full min-h-[9.5rem] w-full flex-col gap-2 border border-[var(--nl-line)] bg-[var(--nl-panel)]/60 p-4 text-start"
                        pickableClassName="hover:border-[var(--nl-gold)]"
                        pickedClassName="!border-[var(--nl-gold)] ring-1 ring-[var(--nl-gold)]"
                      >
                        <span className="noel-display absolute end-3 top-2 text-3xl text-[var(--nl-snow)]/10">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="flex items-start gap-3 font-bold text-[var(--nl-snow)]">
                          {picks.enabled ? (
                            <PickCheck
                              checked={picks.isPicked(service.id)}
                              className="border-[var(--nl-gold)]/60"
                              checkedClassName="!border-[var(--nl-gold)] bg-[var(--nl-gold)] text-[var(--nl-night)]"
                            />
                          ) : null}
                          <span className={cn("min-w-0", picks.enabled && "pe-8")}>
                            {pickLocale(service.name, locale)}
                          </span>
                        </span>
                        <span className="flex-1 text-sm leading-relaxed text-[var(--nl-muted)]">
                          {pickLocale(service.description, locale)}
                        </span>
                        {pickLocale(service.price, locale) ? (
                          <span className="mt-auto pt-1 font-mono text-sm font-bold text-[var(--nl-gold)]">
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
              className="bg-[var(--nl-red)] text-white"
            />

            <Reveal delay={120}>
              <ShopPaymentMethods shop={shop} variant="noel" className="mt-8" />
            </Reveal>
          </div>

          {/* Booking panel */}
          {canBook ? (
          <div className="min-w-0 lg:col-span-5">
            <Reveal delay={80}>
              <aside className="overflow-hidden rounded-2xl border-2 border-[var(--nl-gold)]/40 bg-[var(--nl-deep)] lg:sticky lg:top-28">
                <div className="flex items-center justify-between border-b border-[var(--nl-line)] bg-[var(--nl-red)] px-4 py-3 text-white">
                  <span className="text-[0.65rem] font-extrabold tracking-[0.2em] uppercase">
                    {nl.day}
                  </span>
                  <span aria-hidden className="text-base">🎁
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-[0.65rem] font-bold tracking-[0.2em] text-[var(--nl-muted)] uppercase">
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
                              ? "cursor-not-allowed border-[var(--nl-line)] text-[var(--nl-muted)] opacity-50"
                              : active
                              ? "border-[var(--nl-red)] bg-[var(--nl-red)] text-white"
                              : "border-[var(--nl-line)] text-[var(--nl-soft)] hover:border-[var(--nl-gold)]",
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
                      className="border-[var(--nl-line)] text-[var(--nl-soft)] hover:border-[var(--nl-gold)]"
                      onPick={(iso) => {
                        setPickedDate(iso);
                        setDayOffset(getBookingDayOffset(iso));
                        setTimeId(null);
                      }}
                    />
                  ) : null}

                  <p className="mt-7 text-[0.65rem] font-bold tracking-[0.2em] text-[var(--nl-muted)] uppercase">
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
                              ? "border-[var(--nl-gold)] bg-[var(--nl-gold)] text-[var(--nl-night)]"
                              : "border-[var(--nl-line)] text-[var(--nl-soft)] hover:border-[var(--nl-red)]",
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
                      className="noel-btn noel-btn-red mt-6 w-full"
                      style={{ clipPath: "none" }}
                    >
                      {ui.confirmBooking}
                    </button>
                  ) : (
                    <p className="mt-6 text-center text-xs leading-relaxed text-[var(--nl-muted)]">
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
