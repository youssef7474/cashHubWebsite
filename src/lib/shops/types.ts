import type { Locale } from "@/lib/i18n";
import type { ShopLink } from "./links";

export type { ShopLink };

export type LocalizedString = {
  ar: string;
  en: string;
};

export type ShopTemplateId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type ShopAudience = "men" | "women";

export const SHOP_PAYMENT_METHODS = ["cash", "visa", "instapay", "wallet"] as const;

export type ShopPaymentMethod = (typeof SHOP_PAYMENT_METHODS)[number];

export type ShopLanguageMode = "bilingual" | "en" | "ar";

export type ShopHighlightIcon = "experience" | "sanitized" | "products";

export type ShopHighlight = {
  id: string;
  icon: ShopHighlightIcon;
  title: LocalizedString;
  description: LocalizedString;
};

export type ShopService = {
  id: string;
  name: LocalizedString;
  description: LocalizedString;
  price: LocalizedString;
  /** The price as a number (for the booking total); missing = no price. */
  amount?: number;
};

export type ShopServiceCategory = {
  id: string;
  name: LocalizedString;
  services: ShopService[];
};

export type ShopHoursDay = {
  day: LocalizedString;
  hours: LocalizedString;
};

export type ShopCoordinates = {
  lat: number;
  lng: number;
};

export type ShopContact = {
  phone: string;
  /** Digits only, for https://wa.me/{whatsapp} */
  whatsapp: string;
  address: LocalizedString;
  mapUrl?: string;
  /** Pin the owner saved from the platform's profile page (shop_locations). */
  coordinates?: ShopCoordinates;
  /** Full profile URL, e.g. https://facebook.com/... */
  facebook?: string;
  /** Full profile URL, e.g. https://instagram.com/... */
  instagram?: string;
  /** Full profile URL, e.g. https://tiktok.com/@... */
  tiktok?: string;
};

export type ShopTimeSlot = {
  id: string;
  label: LocalizedString;
};

export type ShopFaq = {
  id: string;
  question: LocalizedString;
  answer: LocalizedString;
};

export type ShopSeo = {
  title: LocalizedString;
  description: LocalizedString;
  keywords: {
    ar: string[];
    en: string[];
  };
  location: LocalizedString;
  country: LocalizedString;
  businessType: LocalizedString;
};

/** Days the website takes no bookings: "YYYY-MM-DD", both days included. */
export type BookingPause = { from: string; to: string };

export type ShopWebsiteData = {
  id: string;
  slug: string;
  subscriptionPlan?: string | null;
  endOfSubscription?: string | null;
  /** Plan feature flags from the shops.features column. */
  features?: Record<string, boolean> | null;
  /** Payment methods the shop accepts (shops.payment_methods column). */
  paymentMethods?: ShopPaymentMethod[];
  templateId: ShopTemplateId;
  languageMode: ShopLanguageMode;
  audience: ShopAudience;
  name: LocalizedString;
  tagline: LocalizedString;
  description: LocalizedString;
  hero?: {
    title: LocalizedString;
    subtitle: LocalizedString;
    ctaText: LocalizedString;
  };
  about: {
    title: LocalizedString;
    body: LocalizedString;
    highlights: ShopHighlight[];
  };
  categories: ShopServiceCategory[];
  timeSlots: ShopTimeSlot[];
  /**
   * Lowercase weekday keys the shop is open, e.g. "monday".
   * Empty/undefined means no restriction (all days bookable).
   */
  workingDays?: string[];
  hours: ShopHoursDay[];
  contact: ShopContact;
  faqs: ShopFaq[];
  seo: ShopSeo;
  /** Rules / terms bullet points (shops.rules), shown on the rules page. */
  rules?: string[];
  /**
   * The customer may pick services (one or more, optional) in the booking
   * popup (shop_website_configs.service_choice).
   */
  serviceChoice?: boolean;
  /**
   * The customer picks a worker in the booking popup
   * (shop_website_configs.worker_choice). The popup loads the workers itself.
   */
  workerChoice?: boolean;
  /**
   * The customer may open a calendar and book any day from today up to 2
   * months ahead (shop_website_configs.booking_calendar). Off = 3 days only.
   */
  bookingCalendar?: boolean;
  /**
   * Days the website takes no bookings ("YYYY-MM-DD", both included):
   * shop_website_configs.booking_pause + booking_pause_from / _to. Null when
   * the switch is off, no days are set or the last day has passed.
   */
  bookingPause?: BookingPause | null;
  /**
   * The shop's logo for the header (shop_website_configs.show_logo + the
   * receipt logo). A black-on-white PNG: ShopBrand makes the white see-through.
   */
  logoUrl?: string | null;
  /** The same logo in its real colours, see-through PNG. Null = none saved. */
  logoColorUrl?: string | null;
  /** Currency label for prices, e.g. { ar: "ج.م", en: "EGP" }. */
  currency?: LocalizedString;
  /**
   * The links page /<slug>/<number>/links is on
   * (shop_website_configs.links_page). Off = that page is not found.
   */
  linksPage?: boolean;
  /** Address of the links page for the header menu; null = page off. */
  linksPath?: string | null;
  /** The links page cards, in order (shop_website_configs.links). */
  links?: ShopLink[];
};

export function pickLocale(value: LocalizedString, locale: Locale): string {
  return value[locale];
}

export function flattenServices(shop: ShopWebsiteData): ShopService[] {
  return shop.categories.flatMap((category) => category.services);
}

export function isShopSubscriptionExpired(
  shop: Pick<ShopWebsiteData, "subscriptionPlan" | "endOfSubscription">,
  now = new Date(),
): boolean {
  if (shop.subscriptionPlan?.trim().toLowerCase() === "expired") {
    return true;
  }

  const endDate = shop.endOfSubscription?.trim();
  if (!endDate) return false;

  // A date-only subscription remains valid through the end of that date.
  if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return endDate < now.toISOString().slice(0, 10);
  }

  const endTime = Date.parse(endDate);
  return Number.isFinite(endTime) && endTime <= now.getTime();
}

/** Website is allowed when features is unset (legacy) or website is explicitly true. */
export function isShopWebsiteFeatureEnabled(
  shop: Pick<ShopWebsiteData, "features">,
): boolean {
  if (!shop.features) return true;
  return shop.features.website === true;
}

/**
 * Advanced HR (attendance + shop rules) is on unless a superadmin turned it
 * off; the rules page is closed while it is off.
 */
export function isShopAdvancedHrEnabled(
  shop: Pick<ShopWebsiteData, "features">,
): boolean {
  return shop.features?.["advanced-hr"] !== false;
}

/** Online booking is shown when features is unset (legacy) or reservations is explicitly true. */
export function isShopReservationFeatureEnabled(
  shop: Pick<ShopWebsiteData, "features">,
): boolean {
  if (!shop.features) return true;
  return shop.features.reservations === true;
}
