import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  BookingPause,
  LocalizedString,
  ShopCoordinates,
  ShopFaq,
  ShopHighlight,
  ShopHighlightIcon,
  ShopLanguageMode,
  ShopPaymentMethod,
  ShopServiceCategory,
  ShopTemplateId,
  ShopTimeSlot,
  ShopWebsiteData,
} from "./types";
import { SHOP_PAYMENT_METHODS } from "./types";
import {
  generateReservationSchedule,
  localizedFriendlyTime,
  normalizeTime24,
} from "./time";
import {
  localizeAddressParts,
  localizePlaceName,
  localizePlaceText,
  isSaudiPlace,
} from "./places";
import { normalizeWorkingDays } from "./working-days";
import { SHOP_AUTO_LINK_TYPES, SHOP_LINK_TYPES, safeWebUrl, type ShopLink, type ShopLinkType } from "./links";

type JsonObject = Record<string, unknown>;

type ShopRow = {
  id: string;
  public_number: number | null;
  shop_name: string | null;
  shop_number: string | null;
  subscription_plan: string | null;
  end_of_subscription: string | null;
  features: unknown;
  payment_methods: unknown;
  /** Rules / terms bullet points (see the shop_rules migration). */
  rules?: unknown;
  type: string | null;
  location: string | null;
  country: string | null;
  /** EGP / SAR, kept up to date by the database (see shop_currency migration). */
  currency?: string | null;
  working_hours_from: string | null;
  working_hours_to: string | null;
  number_of_chairs: number | null;
  working_days: unknown;
  slot_interval_minutes: number | null;
  /** Receipt logo in the "shop-logos" bucket (platform's shop_receipt_logo migration). */
  receipt_logo_path?: string | null;
};

type CategoryRow = {
  id: number;
  title: string;
  description: string | null;
  /** "foreign" = foreign cashier only, never on the website. */
  cashier_type?: string | null;
  /** Position set from the platform (see category_sort_order migration). */
  sort_order?: number | null;
  /** Soft-deleted from the platform (see soft_delete migration). */
  is_deleted?: boolean | null;
};

/**
 * The shop's own category order when the admin panel enabled
 * "category-ordering"; otherwise the query's default order is kept.
 */
function orderCategories(
  categories: CategoryRow[],
  features: Record<string, boolean> | null,
): CategoryRow[] {
  if (features?.["category-ordering"] !== true) return categories;

  const position = (category: CategoryRow) =>
    typeof category.sort_order === "number"
      ? category.sort_order
      : Number.MAX_SAFE_INTEGER;

  return [...categories].sort((a, b) => position(a) - position(b));
}

type ServiceRow = {
  id: number;
  /** Position inside its category, set from the platform (see service_sort_order migration). */
  sort_order?: number | null;
  /** Soft-deleted from the platform (see soft_delete migration). */
  is_deleted?: boolean | null;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
};

/**
 * The shop's own service order inside each category when the admin panel
 * enabled "service-ordering"; otherwise the query's default order is kept.
 */
function orderServices(
  services: ServiceRow[],
  features: Record<string, boolean> | null,
): ServiceRow[] {
  if (features?.["service-ordering"] !== true) return services;

  const position = (service: ServiceRow) =>
    typeof service.sort_order === "number"
      ? service.sort_order
      : Number.MAX_SAFE_INTEGER;

  return [...services].sort((a, b) => position(a) - position(b));
}

type WebsiteConfigRow = {
  shop_id: string;
  theme: number;
  language_mode: string;
  hero: unknown;
  about: unknown;
  advantages: unknown;
  social: unknown;
  faq: unknown;
  seo: unknown;
  /** What the shop hides from the website (see website_hidden_items migration). */
  hidden?: unknown;
  /** Website-only services, no prices (see the platform's website_special_services migration). */
  special_services?: unknown;
  /** Show only special_services instead of the shop's real services. */
  special_services_only?: boolean | null;
  /** Customer picks services when booking (platform's website_service_choice migration). */
  service_choice?: boolean | null;
  /** Customer picks the worker when booking (platform's website_worker_choice migration). */
  worker_choice?: boolean | null;
  /** Calendar booking up to 2 months ahead (platform's website_booking_calendar migration). */
  booking_calendar?: boolean | null;
  /** Stop website bookings on some days (platform's website_booking_pause migration). */
  booking_pause?: boolean | null;
  booking_pause_from?: string | null;
  booking_pause_to?: string | null;
  /** Show the shop's receipt logo in the website header (platform's website_show_logo migration). */
  show_logo?: boolean | null;
  /** Links page on (platform's website_links_page migration). */
  links_page?: boolean | null;
  /** Links page cards: [{ id, type, title { ar, en }, value }]. */
  links?: unknown;
};

type WebsiteHidden = {
  categories: Set<string>;
  services: Set<string>;
  paymentMethods: Set<string>;
};

/** Ids / keys the shop hid from its website; empty = everything shows. */
function parseHidden(value: unknown): WebsiteHidden {
  const list = (key: string) =>
    new Set(
      isObject(value) && Array.isArray(value[key])
        ? (value[key] as unknown[]).map((item) => String(item))
        : [],
    );
  return {
    categories: list("categories"),
    services: list("services"),
    paymentMethods: list("paymentMethods"),
  };
}

const DAY_NAMES: Record<string, LocalizedString> = {
  saturday: { ar: "السبت", en: "Saturday" },
  sunday: { ar: "الأحد", en: "Sunday" },
  monday: { ar: "الاثنين", en: "Monday" },
  tuesday: { ar: "الثلاثاء", en: "Tuesday" },
  wednesday: { ar: "الأربعاء", en: "Wednesday" },
  thursday: { ar: "الخميس", en: "Thursday" },
  friday: { ar: "الجمعة", en: "Friday" },
};

/** Week order used to group consecutive working days into ranges. */
const WEEK_ORDER = [
  "saturday",
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
];

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeFallback(fallback: string | LocalizedString = ""): LocalizedString {
  return typeof fallback === "string"
    ? { ar: fallback, en: fallback }
    : fallback;
}

function localized(
  value: unknown,
  fallback: string | LocalizedString = "",
): LocalizedString {
  const fb = normalizeFallback(fallback);

  if (typeof value === "string") {
    return { ar: value, en: value };
  }

  if (isObject(value)) {
    const ar = stringValue(value.ar);
    const en = stringValue(value.en);

    return {
      ar: ar ?? (fb.ar || en || ""),
      en: en ?? (fb.en || ar || ""),
    };
  }

  return { ar: fb.ar, en: fb.en };
}

function localizedField(
  source: JsonObject,
  key: string,
  fallback: string | LocalizedString = "",
): LocalizedString {
  const direct = source[key];
  if (typeof direct === "string" || isObject(direct)) {
    return localized(direct, fallback);
  }

  const ar = stringValue(source[`${key}_ar`]);
  const en = stringValue(source[`${key}_en`]);
  return localized({ ar, en }, fallback);
}

function localizedFirstField(
  source: JsonObject,
  keys: string[],
  fallback: string | LocalizedString = "",
): LocalizedString {
  for (const key of keys) {
    const value = localizedField(source, key);
    if (value.ar || value.en) return value;
  }

  return localized(fallback);
}

function keywordList(value: unknown): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n]/)
      : [];

  return values
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function localizedKeywords(source: JsonObject) {
  const direct = source.keywords;
  const directObject = isObject(direct) ? direct : {};
  const shared = isObject(direct) ? [] : keywordList(direct);

  return {
    ar: [
      ...keywordList(directObject.ar),
      ...keywordList(source.keywords_ar),
      ...keywordList(source.keywordsAr),
      ...keywordList(source.keyword_ar),
      ...shared,
    ],
    en: [
      ...keywordList(directObject.en),
      ...keywordList(source.keywords_en),
      ...keywordList(source.keywordsEn),
      ...keywordList(source.keyword_en),
      ...shared,
    ],
  };
}

function optionalString(source: JsonObject, ...keys: string[]) {
  for (const key of keys) {
    const value = stringValue(source[key]);
    if (value) return value;
  }

  return undefined;
}

/**
 * Shop numbers are stored in local form — Egypt "01001234567", Saudi
 * "0512345678". WhatsApp needs the country code in place of the leading 0.
 */
function toWhatsAppDigits(digits: string): string {
  if (!digits) return digits;
  if (digits.startsWith("966") || (digits.startsWith("20") && digits.length === 12)) {
    return digits;
  }
  if (digits.startsWith("05") && digits.length === 10) return `966${digits.slice(1)}`;
  if (digits.startsWith("5") && digits.length === 9) return `966${digits}`;
  if (digits.startsWith("1") && digits.length === 10) return `20${digits}`;
  return digits.startsWith("20") ? digits : `2${digits}`;
}

/** Saudi mobile in any common form: 05XXXXXXXX, 5XXXXXXXX, 9665XXXXXXXX. */
function isSaudiMobile(phone: string | null): boolean {
  let digits = (phone ?? "").replace(/D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("966")) digits = digits.slice(3);
  return /^0?5d{8}$/.test(digits);
}

/**
 * Currency label for service prices. A shop is Saudi when its phone is a
 * Saudi mobile or its city is a Saudi city (the platform only offers Saudi
 * cities to Saudi owners); every other shop is Egyptian.
 */
function shopCurrency(
  shop: Pick<ShopRow, "shop_number" | "country" | "currency">,
): LocalizedString {
  // Saved by the database from the owner phone, shop phone and city.
  if (shop.currency === "SAR") return { ar: "ر.س", en: "SAR" };
  if (shop.currency === "EGP") return { ar: "ج.م", en: "EGP" };

  return isSaudiMobile(shop.shop_number) || isSaudiPlace(shop.country)
    ? { ar: "ر.س", en: "SAR" }
    : { ar: "ج.م", en: "EGP" };
}

function templateId(value: number | undefined): ShopTemplateId {
  return value && value >= 1 && value <= 9
    ? (value as ShopTemplateId)
    : 1;
}

function languageMode(value: string | undefined): ShopLanguageMode {
  return value === "en" || value === "ar" ? value : "bilingual";
}

/**
 * Links page cards as saved. A card the owner added gets where tapping goes:
 * a web link opens (an InstaPay ipn.eg link opens the InstaPay app),
 * WhatsApp / phone open the chat / dialer, a wallet number or InstaPay
 * address has no href and is copied. Automatic cards (website, Facebook…)
 * keep their place and on / off, and a value changed for this page only
 * (href set); otherwise linksPageCards fills them in.
 * Unknown types become "other"; added cards with nothing usable are dropped.
 */
function parseLinks(value: unknown): ShopLink[] {
  if (!Array.isArray(value)) return [];
  const text = (entry: unknown, max: number) =>
    typeof entry === "string" ? entry.trim().slice(0, max) : "";
  return value
    .filter(isObject)
    .slice(0, 30)
    .map((item, index): ShopLink | null => {
      const type = (SHOP_LINK_TYPES as readonly string[]).includes(String(item.type))
        ? (item.type as ShopLinkType)
        : "other";
      const active = item.active !== false;
      const title = isObject(item.title) ? item.title : {};
      const base = {
        id: text(item.id, 80) || `link-${index}`,
        type,
        title: { ar: text(title.ar, 60), en: text(title.en, 60) },
        active,
      };
      if (item.auto === true) {
        if (!(SHOP_AUTO_LINK_TYPES as readonly string[]).includes(type)) return null;
        // A value changed on the links page only (platform); else the shop data fills it in.
        const custom = type === "subscribe" ? "" : text(item.value, 300);
        let customHref: string | null = null;
        if (custom && type === "whatsapp") {
          const customDigits = custom.replace(/\D/g, "");
          customHref = customDigits ? `https://wa.me/${toWhatsAppDigits(customDigits)}` : null;
        } else if (custom) {
          customHref = safeWebUrl(custom);
        }
        return { ...base, auto: true, value: customHref ? custom : "", href: customHref };
      }
      const raw = text(item.value, 300);
      if (!raw || type === "website") return null;
      const digits = raw.replace(/[^\d+]/g, "");
      let href: string | null;
      switch (type) {
        case "vodafone_cash":
        case "etisalat_cash":
        case "orange_cash":
        case "we_pay":
          href = null;
          break;
        case "whatsapp":
          href = digits ? `https://wa.me/${toWhatsAppDigits(digits.replace(/\D/g, ""))}` : null;
          break;
        case "phone":
          href = digits ? `tel:${digits}` : null;
          break;
        case "complaint": {
          // The owner picks: call the number (default) or a WhatsApp chat
          // with the first words written.
          const complaintDigits = digits.replace(/\D/g, "");
          if (!complaintDigits) return null;
          href =
            item.open === "whatsapp"
              ? `https://wa.me/${toWhatsAppDigits(complaintDigits)}?text=${encodeURIComponent("عندي شكوى: ")}`
              : `tel:${digits}`;
          break;
        }
        case "instapay":
          // name@instapay is an address to copy, not a link.
          href = raw.includes("@") && !/^https?:\/\//i.test(raw) ? null : safeWebUrl(raw);
          break;
        default:
          href = safeWebUrl(raw);
          // A link card whose link is not a web address shows nothing useful.
          if (!href) return null;
      }
      return { ...base, value: raw, href };
    })
    .filter((link): link is ShopLink => link !== null);
}

/** /<slug>/<number>/links, the slug encoded once even if it came encoded. */
function linksPagePath(shopSlug: string, publicNumber: number): string {
  let slug = shopSlug;
  try {
    slug = decodeURIComponent(shopSlug);
  } catch {
    // Keep it as it came if it is not valid percent-encoding.
  }
  return `/${encodeURIComponent(slug)}/${publicNumber}/links`;
}

/**
 * Stop bookings (booking_pause + from / to): null when off, not set or ended.
 * "Ended" allows one day of slack for time zones; the page checks the
 * customer's own date too.
 */
function parseBookingPause(config: WebsiteConfigRow | null): BookingPause | null {
  if (config?.booking_pause !== true) return null;
  const from = String(config.booking_pause_from ?? "").slice(0, 10);
  const to = String(config.booking_pause_to ?? "").slice(0, 10);
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(from) || !datePattern.test(to)) return null;
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (to < yesterday) return null;
  return from <= to ? { from, to } : { from: to, to: from };
}

/** shops.rules: ordered bullet points, empty strings dropped. */
function parseRules(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseFeatures(value: unknown): Record<string, boolean> | null {
  if (!isObject(value)) return null;

  const features: Record<string, boolean> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "boolean") {
      features[key] = entry;
    }
  }

  return Object.keys(features).length ? features : null;
}

/** Keeps only the payment methods the website knows how to display, in canonical order. */
function parsePaymentMethods(value: unknown): ShopPaymentMethod[] {
  if (!Array.isArray(value)) return [];

  const enabled = new Set(
    value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim().toLowerCase()),
  );

  return SHOP_PAYMENT_METHODS.filter((method) => enabled.has(method));
}

function audienceFromType(type: string | null): "men" | "women" {
  const normalized = type?.toLowerCase() ?? "";
  return /women|woman|female|ladies|نسائ|سيدات/.test(normalized)
    ? "women"
    : "men";
}

function buildTimeSlots(
  from: string | null,
  to: string | null,
  interval: number | null,
  numberOfChairs: number | null,
): ShopTimeSlot[] {
  try {
    const schedule = generateReservationSchedule(
      normalizeTime24(from ?? "12:00"),
      normalizeTime24(to ?? "23:00"),
      interval ?? 60,
      numberOfChairs ?? 1,
    );

    return schedule.slots.map((time) => ({
      // The selected reservation time remains a 24-hour HH:MM value internally.
      id: time,
      label: localizedFriendlyTime(time),
    }));
  } catch (err) {
    console.error("Unable to build reservation time slots:", err);
    return [];
  }
}

function buildHours(shop: ShopRow) {
  const rawDays = Array.isArray(shop.working_days) ? shop.working_days : [];
  let from: string;
  let to: string;
  try {
    from = normalizeTime24(shop.working_hours_from ?? "12:00");
    to = normalizeTime24(shop.working_hours_to ?? "23:00");
  } catch (err) {
    console.error("Unable to build shop hours:", err);
    from = "12:00";
    to = "23:00";
  }
  const hours = {
    ar: `${localizedFriendlyTime(from).ar} — ${localizedFriendlyTime(to).ar}`,
    en: `${localizedFriendlyTime(from).en} — ${localizedFriendlyTime(to).en}`,
  };

  const activeDays = rawDays.filter(
    (day): day is string => typeof day === "string",
  );
  const normalized = activeDays.map((day) => day.toLowerCase());

  // Known week days kept in canonical order; anything else stays as-is.
  const ordered = WEEK_ORDER.filter((day) => normalized.includes(day));
  const unknownDays = activeDays.filter(
    (day) => !WEEK_ORDER.includes(day.toLowerCase()),
  );

  // Group runs of consecutive working days so days off split them apart.
  const groups: string[][] = [];
  for (const day of ordered) {
    const index = WEEK_ORDER.indexOf(day);
    const lastGroup = groups[groups.length - 1];
    const lastIndex = lastGroup
      ? WEEK_ORDER.indexOf(lastGroup[lastGroup.length - 1])
      : -2;

    if (lastGroup && index === lastIndex + 1) {
      lastGroup.push(day);
    } else {
      groups.push([day]);
    }
  }

  const rows = groups.map((group) => {
    const first = DAY_NAMES[group[0]];
    const last = DAY_NAMES[group[group.length - 1]];
    const day =
      group.length === 1
        ? first
        : { ar: `${first.ar} — ${last.ar}`, en: `${first.en} — ${last.en}` };

    return { day, hours };
  });

  for (const day of unknownDays) {
    rows.push({ day: localized(day), hours });
  }

  return rows;
}

function mapHighlights(
  advantages: unknown,
  about: JsonObject,
  shop: ShopRow,
): ShopHighlight[] {
  const value = Array.isArray(advantages)
    ? advantages
    : isObject(advantages) && Array.isArray(advantages.items)
      ? advantages.items
      : about.highlights;

  if (Array.isArray(value)) {
    const highlights = value.flatMap((item, index): ShopHighlight[] => {
      if (!isObject(item)) return [];

      const rawIcon = stringValue(item.icon);
      const icon: ShopHighlightIcon =
        rawIcon === "sanitized" || rawIcon === "products"
          ? rawIcon
          : "experience";

      return [{
        id: stringValue(item.id) ?? `highlight-${index}`,
        icon,
        title: localizedField(item, "title"),
        description: localizedField(item, "description"),
      }];
    });

    if (highlights.length) return highlights;
  }

  return [
    {
      id: "capacity",
      icon: "experience",
      title: {
        ar: `السعة: ${shop.number_of_chairs ?? 1} كرسي`,
        en: `Capacity: ${shop.number_of_chairs ?? 1} chair${shop.number_of_chairs === 1 ? "" : "s"}`,
      },
      description: {
        ar: "جاهزون لاستقبال حجوزاتكم خلال ساعات العمل.",
        en: "Ready to receive your bookings during working hours.",
      },
    },
  ];
}

function mapFaq(value: unknown): ShopFaq[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item, index): ShopFaq[] => {
    if (!isObject(item)) return [];

    return [{
      id: stringValue(item.id) ?? `faq-${index}`,
      question: localizedField(item, "question"),
      answer: localizedField(item, "answer"),
    }];
  });
}

function mapCategories(
  categories: CategoryRow[],
  services: ServiceRow[],
  currency: LocalizedString,
): ShopServiceCategory[] {
  return categories.map((category) => ({
    id: String(category.id),
    name: localized(category.title),
    services: services
      .filter((service) => service.category_id === category.id)
      .map((service) => ({
        id: String(service.id),
        name: localized(service.name),
        description: localized(service.description ?? ""),
        price: {
          ar: `${service.price} ${currency.ar}`,
          en: `${service.price} ${currency.en}`,
        },
        ...(Number.isFinite(Number(service.price)) ? { amount: Number(service.price) } : {}),
      })),
  }));
}

/**
 * The shop's website-only special services (foreign cashier): headings with
 * their services, no prices. Services without a name and headings left
 * empty are skipped.
 */
function mapSpecialServices(value: unknown): ShopServiceCategory[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((group, index): ShopServiceCategory[] => {
    if (!isObject(group)) return [];
    const services = (Array.isArray(group.services) ? group.services : []).flatMap(
      (service, serviceIndex) => {
        if (!isObject(service)) return [];
        const name = localized(service.name);
        if (!name.ar && !name.en) return [];
        return [{
          id: stringValue(service.id) ?? `special-${index}-${serviceIndex}`,
          name,
          description: localized(service.description),
          // No price for special services; the themes leave the price out.
          price: { ar: "", en: "" },
        }];
      },
    );
    if (services.length === 0) return [];
    return [{
      id: stringValue(group.id) ?? `special-${index}`,
      name: localized(group.title),
      services,
    }];
  });
}

function toCoordinates(data: unknown): ShopCoordinates | undefined {
  const row = Array.isArray(data) ? data[0] : data;
  if (!isObject(row)) return undefined;
  const lat = Number(row.latitude);
  const lng = Number(row.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return { lat, lng };
}

async function fetchShopWebsite(
  shopSlug: string,
  publicNumberParam: string,
): Promise<ShopWebsiteData | null> {
  const publicNumber = Number(publicNumberParam);
  if (!Number.isInteger(publicNumber) || publicNumber <= 0) return null;

  const supabase = await createClient();

  // The URL never carries the Supabase id: resolve the shop_id from the
  // slug, then cross-check it against the public_number from the URL
  // before trusting it. A slug/public_number pair that doesn't match the
  // same shop is treated as not found.
  const configLookup = await supabase
    .from("shop_website_configs")
    // All columns, so "hidden" is picked up once its migration has run.
    .select("*")
    .eq("slug", shopSlug)
    .maybeSingle();

  if (configLookup.error) {
    console.error("Unable to load shop website:", configLookup.error.message);
    return null;
  }

  const config = configLookup.data as WebsiteConfigRow | null;
  if (!config) return null;

  const shopId = config.shop_id;

  const [shopResult, categoriesResult, servicesResult, locationResult] = await Promise.all([
    supabase
      .from("shops")
      // All columns, so shops.currency is picked up once its migration has run
      // without breaking pages before it has.
      .select("*")
      .eq("id", shopId)
      .eq("public_number", publicNumber)
      .maybeSingle(),
    // Disabled or deleted categories (and their services) stay off the
    // website. All columns, so sort_order / is_deleted are picked up once
    // their migrations have run.
    supabase
      .from("catigories")
      .select("*")
      .eq("shop_id", shopId)
      .eq("is_active", true)
      .order("id"),
    // All columns, so is_deleted / sort_order are picked up once their
    // migrations have run.
    supabase
      .from("services")
      .select("*")
      .eq("shop_id", shopId)
      .eq("is_active", true)
      .order("id"),
    // Optional pin from the platform profile page. An error (e.g. the SQL
    // function not created yet) just means no map, never a broken page.
    supabase.rpc("get_shop_public_location", { p_shop_id: shopId }),
  ]);

  const error = shopResult.error ?? categoriesResult.error ?? servicesResult.error;

  if (error) {
    console.error("Unable to load shop website:", error.message);
    return null;
  }

  // The public_number didn't match the shop the slug points to.
  if (!shopResult.data) return null;

  try {
    const shop = shopResult.data as ShopRow;
    const features = parseFeatures(shop.features);
    // Hidden from the website by the shop (the cashier still shows them).
    const hidden = parseHidden(config.hidden);
    // Foreign categories and their services stay on the foreign cashier.
    const isForeignCategory = (category: CategoryRow) =>
      features?.["foreign-cashier"] === true && category.cashier_type === "foreign";
    const allCategories = (categoriesResult.data ?? []) as CategoryRow[];
    const foreignCategoryIds = new Set(allCategories.filter(isForeignCategory).map((c) => c.id));
    const liveServices = ((servicesResult.data ?? []) as ServiceRow[]).filter(
      (service) => service.is_deleted !== true && !foreignCategoryIds.has(service.category_id),
    );
    const services = orderServices(
      liveServices.filter((service) => !hidden.services.has(String(service.id))),
      features,
    );
    const categories = orderCategories(
      allCategories.filter(
        (category) =>
          category.is_deleted !== true &&
          !isForeignCategory(category) &&
          !hidden.categories.has(String(category.id)) &&
          // A category with no services to show stays off the website.
          services.some((service) => service.category_id === category.id),
      ),
      features,
    );
    const hero = isObject(config?.hero) ? config.hero : {};
    const about = isObject(config?.about) ? config.about : {};
    const social = isObject(config?.social) ? config.social : {};
    const seo = isObject(config?.seo) ? config.seo : {};
    const shopName = shop.shop_name ?? "Shop";
    const address = localizeAddressParts(shop.location, shop.country);
    const location = localizePlaceName(shop.location ?? "");
    const country = localizePlaceName(shop.country ?? "");
    const phone = optionalString(social, "phone") ?? shop.shop_number ?? "";
    const whatsappDigits = (
      optionalString(social, "whatsapp", "whats_app") ?? phone
    ).replace(/\D/g, "");
    const whatsapp = toWhatsAppDigits(whatsappDigits);

    return {
      id: shop.id,
      slug: shopSlug,
      subscriptionPlan: shop.subscription_plan,
      endOfSubscription: shop.end_of_subscription,
      features,
      paymentMethods: parsePaymentMethods(shop.payment_methods).filter(
        (method) => !hidden.paymentMethods.has(method),
      ),
      rules: parseRules(shop.rules),
      serviceChoice: config.service_choice === true,
      workerChoice: config.worker_choice === true,
      bookingCalendar: config.booking_calendar === true,
      bookingPause: parseBookingPause(config),
      linksPage: config.links_page === true,
      linksPath: config.links_page === true ? linksPagePath(shopSlug, publicNumber) : null,
      links: config.links_page === true ? parseLinks(config.links) : [],
      // The receipt logo (black on white PNG), only when the shop turned it on.
      logoUrl:
        config.show_logo === true && shop.receipt_logo_path
          ? supabase.storage.from("shop-logos").getPublicUrl(shop.receipt_logo_path).data.publicUrl
          : null,
      // "…-bw.png" means the platform saved a colour copy as "…-color.png".
      logoColorUrl:
        config.show_logo === true && shop.receipt_logo_path?.endsWith("-bw.png")
          ? supabase.storage
              .from("shop-logos")
              .getPublicUrl(shop.receipt_logo_path.replace(/-bw\.png$/, "-color.png")).data.publicUrl
          : null,
      currency: shopCurrency(shop),
      templateId: templateId(config?.theme),
      languageMode: languageMode(config?.language_mode),
      audience: audienceFromType(shop.type),
      name: localizedField(hero, "name", shopName),
      tagline: localizedField(
        hero,
        "tagline",
        shop.type ?? "Welcome",
      ),
      description: localizedField(
        hero,
        "description",
        localizedField(seo, "description", address),
      ),
      hero: {
        title: localizedFirstField(
          hero,
          ["headline", "title", "name"],
          shopName,
        ),
        subtitle: localizedFirstField(
          hero,
          ["subheadline", "subtitle", "tagline"],
          shop.type ?? "Welcome",
        ),
        ctaText: localizedFirstField(
          hero,
          ["ctaText", "cta_text", "buttonText", "button_text", "cta"],
        ),
      },
      about: {
        title: localizedField(about, "title", {
          ar: "من نحن",
          en: "About us",
        }),
        body: localizedFirstField(about, ["body", "description"], address),
        highlights: mapHighlights(config?.advantages, about, shop),
      },
      // The shop's switch (foreign cashier on): only its special services.
      categories:
        features?.["foreign-cashier"] === true && config.special_services_only === true
          ? mapSpecialServices(config.special_services)
          : mapCategories(categories, services, shopCurrency(shop)),
      timeSlots: buildTimeSlots(
        shop.working_hours_from,
        shop.working_hours_to,
        shop.slot_interval_minutes,
        shop.number_of_chairs,
      ),
      workingDays: normalizeWorkingDays(shop.working_days),
      hours: buildHours(shop),
      contact: {
        phone,
        whatsapp,
        address: (() => {
          const configured = localizedField(social, "address");
          if (configured.ar || configured.en) {
            return {
              ar: configured.ar
                ? localizePlaceText(configured.ar).ar
                : configured.en
                  ? localizePlaceText(configured.en).ar
                  : address.ar,
              en: configured.en
                ? localizePlaceText(configured.en).en
                : configured.ar
                  ? localizePlaceText(configured.ar).en
                  : address.en,
            };
          }
          return address;
        })(),
        mapUrl: optionalString(social, "mapUrl", "map_url"),
        coordinates: toCoordinates(locationResult.data),
        facebook: optionalString(social, "facebook"),
        instagram: optionalString(social, "instagram"),
        tiktok: optionalString(social, "tiktok"),
      },
      faqs: mapFaq(config?.faq),
      seo: {
        title: localizedFirstField(seo, ["title", "metaTitle", "meta_title"]),
        description: localizedFirstField(
          seo,
          ["description", "metaDescription", "meta_description"],
        ),
        keywords: localizedKeywords(seo),
        location: (() => {
          const configured = localizedFirstField(seo, ["location", "area"]);
          if (configured.ar || configured.en) {
            return {
              ar: configured.ar
                ? localizePlaceText(configured.ar).ar
                : location.ar,
              en: configured.en
                ? localizePlaceText(configured.en).en
                : location.en,
            };
          }
          return location;
        })(),
        country: (() => {
          const configured = localizedFirstField(seo, ["country"]);
          if (configured.ar || configured.en) {
            return {
              ar: configured.ar
                ? localizePlaceName(configured.ar).ar
                : country.ar,
              en: configured.en
                ? localizePlaceName(configured.en).en
                : country.en,
            };
          }
          return country;
        })(),
        businessType: localizedFirstField(
          seo,
          ["businessType", "business_type", "type"],
          shop.type ?? "",
        ),
      },
    };
  } catch (err) {
    console.error("Failed to map shop website data:", err);
    return null;
  }
}

// generateMetadata and the page both call this function during one request.
export const getShopWebsite = cache(fetchShopWebsite);
