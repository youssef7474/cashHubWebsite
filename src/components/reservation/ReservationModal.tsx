"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/i18n";
import type { LocalizedString, ShopServiceCategory } from "@/lib/shops/types";
import { formatPrice } from "@/lib/pricing";
import { getBarberUi } from "@/themes/barber/ui";
import {
  createReservation,
  findClientByPhone,
  getShopWorkers,
  type PublicWorker,
} from "@/lib/reservations/actions";

type LookupState =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "found"; clientId: string; name: string }
  | { phase: "not_found" }
  | { phase: "invalid" }
  | { phase: "error" };

export type ReservationModalProps = {
  open: boolean;
  onClose: () => void;
  onAvailabilityChanged?: () => void;
  shopId: string;
  locale: Locale;
  dayText: string;
  /** YYYY-MM-DD reservation date. */
  dateISO: string;
  timeText: string;
  /** 24-hour HH:MM slot value. */
  time24: string;
  /**
   * Categories with their services the customer may pick (one or more,
   * optional). Only passed while the shop has "customer picks the service" on;
   * empty/undefined = no picker.
   */
  serviceCategories?: ShopServiceCategory[];
  /** Currency label for the prices and the total. */
  currency?: LocalizedString;
};

export function ReservationModal(props: ReservationModalProps) {
  // Mount the dialog only while open so its form state resets between uses.
  if (!props.open) return null;
  return <ReservationDialog {...props} />;
}

function ReservationDialog({
  onClose,
  onAvailabilityChanged,
  shopId,
  locale,
  dayText,
  dateISO,
  timeText,
  time24,
  serviceCategories = [],
  currency,
}: ReservationModalProps) {
  const ui = getBarberUi(locale);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [lookup, setLookup] = useState<LookupState>({ phase: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<
    "success" | "error" | "duplicate" | "slot_booked" | "worker" | null
  >(null);
  // Only filled when the shop lets customers pick a worker.
  const [workers, setWorkers] = useState<PublicWorker[]>([]);
  // "" = none picked yet. Picking is a must while the shop shows workers.
  const [workerId, setWorkerId] = useState("");
  const [workerError, setWorkerError] = useState(false);
  // Ids of the services the customer ticked (optional, any number).
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  // Categories that have services; the open one shows its services.
  const categories = serviceCategories.filter((category) => category.services.length > 0);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const openCategory = categories.find((category) => category.id === categoryId) ?? categories[0];
  const [nameError, setNameError] = useState(false);
  const lookupSeq = useRef(0);
  // The page reloads the booked times only when the window is closed: a
  // reload right away can make the picked time "full" and the page would
  // remove this window before the client sees the success screen.
  const refreshOnClose = useRef(false);
  const handleClose = useCallback(() => {
    if (refreshOnClose.current) {
      refreshOnClose.current = false;
      onAvailabilityChanged?.();
    }
    onClose();
  }, [onClose, onAvailabilityChanged]);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  // Stop a phone lookup still waiting when the window goes away.
  useEffect(
    () => () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    getShopWorkers(shopId).then((list) => {
      if (!cancelled) setWorkers(list);
    });
    return () => {
      cancelled = true;
    };
  }, [shopId]);

  const handlePhoneChange = (value: string) => {
    setPhone(value);

    const seq = ++lookupSeq.current;
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    const digits = value.replace(/\D/g, "");
    if (digits.length < 8) {
      setLookup({ phase: "idle" });
      return;
    }

    setLookup({ phase: "checking" });
    debounceTimer.current = setTimeout(async () => {
      const res = await findClientByPhone(shopId, digits);
      if (seq !== lookupSeq.current) return;
      if (res.status === "found") {
        setLookup({ phase: "found", clientId: res.clientId, name: res.name });
        setName(res.name);
        setNameError(false);
      } else if (res.status === "not_found") {
        setLookup({ phase: "not_found" });
        setName("");
      } else if (res.status === "invalid_phone") {
        setLookup({ phase: "invalid" });
      } else {
        setLookup({ phase: "error" });
      }
    }, 450);
  };

  const found = lookup.phase === "found";
  const isNew = lookup.phase === "not_found";
  const nameDisabled = !isNew;
  const needsWorker = workers.length > 0;
  const workerName = workers.find((w) => w.id === workerId)?.name ?? "";
  const serviceName = (name: LocalizedString) => name[locale] || name.ar || name.en;
  const pickedServices = categories
    .flatMap((category) => category.services)
    .filter((service) => serviceIds.includes(service.id));
  const pickedServicesText = pickedServices
    .map((service) => serviceName(service.name))
    .join(locale === "ar" ? "، " : ", ");
  // Total of the picked services that have a price (special services have none).
  const pricedPicks = pickedServices.filter((service) => typeof service.amount === "number");
  const totalAmount = pricedPicks.reduce((sum, service) => sum + (service.amount ?? 0), 0);
  const currencyText = currency ? currency[locale] || currency.ar : "";
  const moneyText = (value: number) => `${formatPrice(value)} ${currencyText}`.trim();
  const totalText = pricedPicks.length > 0 ? moneyText(totalAmount) : "";
  const pickedInCategory = (id: string) =>
    categories
      .find((category) => category.id === id)
      ?.services.filter((service) => serviceIds.includes(service.id)).length ?? 0;
  const toggleService = (id: string) =>
    setServiceIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  const canSubmit =
    !submitting &&
    result !== "success" &&
    (found || (isNew && name.trim().length > 0));

  const handleSubmit = async () => {
    if (isNew && !name.trim()) {
      setNameError(true);
      return;
    }
    if (needsWorker && !workerId) {
      setWorkerError(true);
      return;
    }
    setSubmitting(true);
    setResult(null);
    const res = await createReservation({
      shopId,
      phone,
      name,
      clientId: found ? lookup.clientId : null,
      date: dateISO,
      time: time24,
      workerId: workerId || null,
      // The shop reads its bookings in Arabic, so the Arabic name is saved.
      services: pickedServices.map((service) => ({
        id: service.id,
        name: service.name.ar || service.name.en,
      })),
    });
    setSubmitting(false);
    if (res.ok) {
      setResult("success");
      refreshOnClose.current = true;
    } else if (res.error === "duplicate_daily_reservation") {
      setResult("duplicate");
    } else if (res.error === "slot_fully_booked") {
      setResult("slot_booked");
      refreshOnClose.current = true;
    } else if (res.error === "worker_required") {
      setWorkerError(true);
      getShopWorkers(shopId).then(setWorkers);
    } else if (res.error === "invalid_worker") {
      setResult("worker");
      setWorkerId("");
      getShopWorkers(shopId).then(setWorkers);
    } else {
      setResult("error");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ui.modalTitle}
    >
      <button
        type="button"
        aria-label={ui.modalClose}
        onClick={handleClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />

      <div
        dir={locale === "ar" ? "rtl" : "ltr"}
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white text-gray-900 shadow-2xl"
      >
        {/* Top: stays in place while the middle scrolls. */}
        <div className="flex shrink-0 items-start justify-between gap-4 px-6 pb-4 pt-6 sm:px-7 sm:pt-7">
          <h2 className="text-lg font-bold">{ui.modalTitle}</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={ui.modalClose}
            className="rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden>
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Middle: the only part that scrolls, with a thin scrollbar. */}
        <div className="booking-modal-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-6 sm:px-7">
        {result === "success" ? (
          <BookingSuccess
            title={ui.modalSuccess}
            rows={[
              { label: ui.modalSummaryDay, value: dayText },
              { label: ui.modalSummaryTime, value: timeText },
              ...(workerName ? [{ label: ui.modalSummaryWorker, value: workerName }] : []),
              ...(pickedServicesText
                ? [{ label: ui.modalSummaryServices, value: pickedServicesText }]
                : []),
              ...(totalText ? [{ label: ui.modalServicesTotal, value: totalText }] : []),
            ]}
            closeLabel={ui.modalClose}
            onClose={handleClose}
          />
        ) : (
        <>
        {/* Booking summary */}
        <dl className="space-y-2.5 rounded-2xl bg-gray-50 p-4 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="font-medium text-gray-500">{ui.modalSummaryDay}</dt>
            <dd className="text-end font-semibold">{dayText}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="font-medium text-gray-500">{ui.modalSummaryTime}</dt>
            <dd className="text-end font-semibold">{timeText}</dd>
          </div>
        </dl>

        {/* Phone */}
        <div className="mt-5">
          <label
            htmlFor="reservation-phone"
            className="mb-1.5 block text-sm font-semibold"
          >
            {ui.modalPhoneLabel}
          </label>
          <input
            id="reservation-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder={ui.modalPhonePlaceholder}
            className={cn(
              "w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors",
              locale === "ar" ? "text-end" : "text-start",
              lookup.phase === "invalid"
                ? "border-red-400 focus:border-red-500"
                : "border-gray-200 focus:border-gray-900",
            )}
          />
          <p
            className={cn(
              "mt-1.5 min-h-5 text-xs",
              found ? "text-green-600" : "text-gray-500",
              (lookup.phase === "invalid" || lookup.phase === "error") &&
                "text-red-500",
            )}
          >
            {lookup.phase === "checking"
              ? ui.modalChecking
              : found
                ? ui.modalWelcomeBack(lookup.name)
                : isNew
                  ? ui.modalNewClient
                  : lookup.phase === "invalid"
                    ? ui.modalInvalidPhone
                    : lookup.phase === "error"
                      ? ui.modalLookupError
                      : ""}
          </p>
        </div>

        {/* Name */}
        <div className="mt-2">
          <label
            htmlFor="reservation-name"
            className="mb-1.5 block text-sm font-semibold"
          >
            {ui.modalNameLabel}
          </label>
          <input
            id="reservation-name"
            type="text"
            autoComplete="name"
            value={name}
            disabled={nameDisabled}
            onChange={(e) => {
              setName(e.target.value);
              if (e.target.value.trim()) setNameError(false);
            }}
            placeholder={isNew ? ui.modalNamePlaceholder : ""}
            className={cn(
              "w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors",
              nameDisabled
                ? "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-500"
                : nameError
                  ? "border-red-400 focus:border-red-500"
                  : "border-gray-200 focus:border-gray-900",
            )}
          />
          {nameError ? (
            <p className="mt-1.5 text-xs text-red-500">{ui.modalNameRequired}</p>
          ) : null}
        </div>

        {/* Worker (required) — only when the shop allows picking one. */}
        {needsWorker ? (
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold">
              {ui.modalWorkerLabel} <span className="text-red-500">*</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {workers.map((worker) => {
                const selected = workerId === worker.id;
                return (
                  <button
                    key={worker.id}
                    type="button"
                    onClick={() => {
                      setWorkerId(worker.id);
                      setWorkerError(false);
                    }}
                    aria-pressed={selected}
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                      selected
                        ? "border-gray-900 bg-gray-900 text-white"
                        : workerError
                          ? "border-red-400 text-gray-700 hover:bg-gray-50"
                          : "border-gray-200 text-gray-700 hover:bg-gray-50",
                    )}
                  >
                    {worker.name}
                  </button>
                );
              })}
            </div>
            {workerError ? (
              <p className="mt-1.5 text-xs text-red-500">{ui.modalWorkerRequired}</p>
            ) : null}
          </div>
        ) : null}

        {/* Services (optional, one or more) — only when the shop allows picking them.
            Pick a category, then tick its services; the total adds them up. */}
        {categories.length > 0 && openCategory ? (
          <div className="mt-5">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
              <span>{ui.modalServicesLabel}</span>
              <span className="font-normal text-gray-500">{ui.modalServicesOptional}</span>
            </p>
            <p className="mt-1.5 mb-3 text-xs text-gray-500">{ui.modalServicesHint}</p>

            {/* Categories */}
            {categories.length > 1 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {categories.map((category) => {
                  const active = category.id === openCategory.id;
                  const count = pickedInCategory(category.id);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setCategoryId(category.id)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                        active
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 text-gray-700 hover:bg-gray-50",
                      )}
                    >
                      {serviceName(category.name) || ui.modalServicesLabel}
                      {count > 0 ? (
                        <span
                          className={cn(
                            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold",
                            active ? "bg-white text-gray-900" : "bg-gray-900 text-white",
                          )}
                        >
                          {count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Services of the open category, with their prices */}
            <div className="space-y-2">
              {openCategory.services.map((service) => {
                const selected = serviceIds.includes(service.id);
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => toggleService(service.id)}
                    aria-pressed={selected}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-start transition-colors",
                      selected
                        ? "border-gray-900 bg-gray-50"
                        : "border-gray-200 hover:bg-gray-50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                        selected ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300",
                      )}
                      aria-hidden
                    >
                      {selected ? (
                        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                          <path
                            d="M5 10.5l3.2 3.2L15 7"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold">
                      {serviceName(service.name)}
                    </span>
                    {typeof service.amount === "number" ? (
                      <span className="shrink-0 text-sm font-bold" dir="ltr">
                        {moneyText(service.amount)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Total of the picked services */}
            {pickedServices.length > 0 ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-gray-900 px-4 py-3 text-white">
                <span className="text-sm font-semibold">
                  {ui.modalServicesTotal} ({pickedServices.length})
                </span>
                {totalText ? (
                  <span className="text-base font-bold" dir="ltr">
                    {totalText}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        </>
        )}
        </div>

        {/* Bottom: messages and buttons stay in place while the middle scrolls. */}
        {result !== "success" ? (
        <div className="shrink-0 border-t border-gray-100 px-6 pb-6 pt-4 sm:px-7">
        {result === "error" ? (
          <p className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {ui.modalError}
          </p>
        ) : result === "duplicate" ? (
          <p className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
            {ui.modalDuplicateReservation}
          </p>
        ) : result === "slot_booked" ? (
          <p className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
            {ui.modalSlotFullyBooked}
          </p>
        ) : result === "worker" ? (
          <p className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
            {ui.modalWorkerUnavailable}
          </p>
        ) : null}

        <div className="flex gap-3">
          {(
            <>
              <button
                type="button"
                onClick={handleClose}
                className="h-11 flex-1 rounded-full border border-gray-200 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
              >
                {ui.modalCancel}
              </button>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="h-11 flex-1 rounded-full bg-gray-900 text-sm font-semibold text-white transition-colors hover:bg-gray-800 disabled:pointer-events-none disabled:opacity-40"
              >
                {submitting ? ui.modalSubmitting : ui.modalSubmit}
              </button>
            </>
          )}
        </div>
        </div>
        ) : null}
      </div>
    </div>
  );
}

const CONFETTI = [
  { x: -70, y: -50, color: "#22c55e", delay: 0 },
  { x: 72, y: -44, color: "#f59e0b", delay: 40 },
  { x: -58, y: 40, color: "#3b82f6", delay: 80 },
  { x: 64, y: 46, color: "#ec4899", delay: 20 },
  { x: 0, y: -78, color: "#a855f7", delay: 60 },
  { x: -86, y: -4, color: "#f59e0b", delay: 100 },
  { x: 88, y: 2, color: "#22c55e", delay: 120 },
  { x: 8, y: 76, color: "#3b82f6", delay: 50 },
];

/** Booked: a green tick that pops and draws itself, a ring, a few confetti dots, then the summary. */
function BookingSuccess({
  title,
  rows,
  closeLabel,
  onClose,
}: {
  title: string;
  rows: { label: string; value: string }[];
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <div className="mt-4 flex flex-col items-center text-center" role="status" aria-live="polite">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <span className="booking-ring absolute inset-0 rounded-full bg-green-400/40" aria-hidden />
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            aria-hidden
            className="booking-confetti absolute h-2.5 w-2.5 rounded-full"
            style={
              {
                backgroundColor: c.color,
                "--x": `${c.x}px`,
                "--y": `${c.y}px`,
                animationDelay: `${250 + c.delay}ms`,
              } as React.CSSProperties
            }
          />
        ))}
        <span className="booking-pop relative flex h-24 w-24 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/30">
          <svg viewBox="0 0 52 52" className="h-14 w-14" fill="none" aria-hidden>
            <path
              className="booking-check"
              d="M14 27l8 8 16-17"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      <p className="booking-rise mt-4 text-lg font-bold text-green-700">{title}</p>

      <dl className="booking-rise mt-4 w-full space-y-2.5 rounded-2xl bg-green-50 p-4 text-sm" style={{ animationDelay: "650ms" }}>
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-3">
            <dt className="font-medium text-gray-500">{row.label}</dt>
            <dd className="text-end font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={onClose}
        className="booking-rise mt-5 h-11 w-full rounded-full bg-gray-900 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
        style={{ animationDelay: "750ms" }}
      >
        {closeLabel}
      </button>
    </div>
  );
}
