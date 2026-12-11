"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/i18n";
import type { LocalizedString, ShopService, ShopWebsiteData } from "@/lib/shops/types";
import { flattenServices } from "@/lib/shops/types";
import { formatPrice } from "@/lib/pricing";
import { getBarberUi } from "@/themes/barber/ui";

/**
 * "Customer picks the service" (shop.serviceChoice): the customer ticks the
 * services right on the page's service list (optional, any number), then the
 * booking window only shows what was picked.
 */
export function useServicePicks(shop: ShopWebsiteData, canBook: boolean) {
  const enabled = canBook && shop.serviceChoice === true;
  const [ids, setIds] = useState<string[]>([]);
  const picked = useMemo(
    () => (enabled ? flattenServices(shop).filter((service) => ids.includes(service.id)) : []),
    [enabled, shop, ids],
  );
  const toggle = useCallback(
    (id: string) =>
      setIds((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id])),
    [],
  );
  const clear = useCallback(() => setIds([]), []);
  const isPicked = (id: string) => enabled && ids.includes(id);
  return { enabled, picked, isPicked, toggle, clear };
}

export type ServicePicks = ReturnType<typeof useServicePicks>;

/** Total of the picked services that have a price ("" when none has one). */
export function servicesTotalText(
  services: ShopService[],
  currency: LocalizedString | undefined,
  locale: Locale,
): string {
  const priced = services.filter((service) => typeof service.amount === "number");
  if (priced.length === 0) return "";
  const total = priced.reduce((sum, service) => sum + (service.amount ?? 0), 0);
  const currencyText = currency ? currency[locale] || currency.ar : "";
  return `${formatPrice(total)} ${currencyText}`.trim();
}

/**
 * A service row: a plain block while picking is off, a toggle button while on.
 */
export function PickRow({
  picks,
  serviceId,
  as: Tag = "div",
  className,
  pickableClassName,
  pickedClassName,
  children,
}: {
  picks: ServicePicks;
  serviceId: string;
  as?: "div" | "article";
  className?: string;
  /** Extra classes while picking is on (hover etc.). */
  pickableClassName?: string;
  /** Extra classes while this service is picked. */
  pickedClassName?: string;
  children: ReactNode;
}) {
  if (!picks.enabled) return <Tag className={className}>{children}</Tag>;
  const picked = picks.isPicked(serviceId);
  return (
    <button
      type="button"
      onClick={() => picks.toggle(serviceId)}
      aria-pressed={picked}
      className={cn(className, "cursor-pointer transition-colors", pickableClassName, picked && pickedClassName)}
    >
      {children}
    </button>
  );
}

/** The tick box shown at the start of a pickable service row. */
export function PickCheck({
  checked,
  className,
  checkedClassName,
}: {
  checked: boolean;
  className?: string;
  checkedClassName?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
        className,
        checked && checkedClassName,
      )}
    >
      {checked ? (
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
  );
}

/** Under the service list: how many were picked, their total and a clear button. */
export function PickedServicesBar({
  picks,
  locale,
  currency,
  className,
}: {
  picks: ServicePicks;
  locale: Locale;
  currency?: LocalizedString;
  className?: string;
}) {
  if (!picks.enabled || picks.picked.length === 0) return null;
  const ui = getBarberUi(locale);
  const totalText = servicesTotalText(picks.picked, currency, locale);
  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3",
        className,
      )}
    >
      <span className="text-sm font-semibold">{ui.selectedCount(picks.picked.length)}</span>
      <span className="flex items-center gap-3">
        {totalText ? (
          <span className="text-sm font-semibold">
            {ui.modalServicesTotal}{" "}
            <span className="text-base font-bold" dir="ltr">
              {totalText}
            </span>
          </span>
        ) : null}
        <button
          type="button"
          onClick={picks.clear}
          className="rounded-full border border-current/30 px-3 py-1 text-xs font-semibold opacity-80 transition-opacity hover:opacity-100"
        >
          {ui.clearSelection}
        </button>
      </span>
    </div>
  );
}
