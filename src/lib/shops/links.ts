import type { LocalizedString } from "./types";

/**
 * Links page (shop_website_configs.links): the card types. Keep the keys in
 * step with the platform's src/features/Website/websiteLinks.js.
 */
export const SHOP_LINK_TYPES = [
  "subscribe",
  "website",
  "location",
  "instapay",
  "vodafone_cash",
  "etisalat_cash",
  "orange_cash",
  "we_pay",
  "whatsapp",
  "phone",
  "complaint",
  "facebook",
  "instagram",
  "tiktok",
  "maps",
  "other",
] as const;

export type ShopLinkType = (typeof SHOP_LINK_TYPES)[number];

/**
 * Cards the page makes by itself from what the shop already has (the website
 * address, the social links, WhatsApp) — and "subscribe", which opens a form
 * (name + phone) instead of a link. The owner can only hide or move them.
 */
export const SHOP_AUTO_LINK_TYPES = [
  "subscribe",
  "website",
  "location",
  "facebook",
  "instagram",
  "tiktok",
  "whatsapp",
] as const;

export type ShopAutoLinkType = (typeof SHOP_AUTO_LINK_TYPES)[number];

export type ShopLink = {
  id: string;
  type: ShopLinkType;
  /** What the owner typed as the card's name; empty = the type's name shows. */
  title: LocalizedString;
  /** The link or number as typed. */
  value: string;
  /** Where tapping goes; null = tapping copies `value` (wallet numbers…). */
  href: string | null;
  /** Hidden by the owner (stays saved, not shown). */
  active: boolean;
  /** Made from the shop data (website, social…), not typed on the card. */
  auto?: boolean;
};

/** Brand-ish colour of each card type (the icon's circle). */
export const SHOP_LINK_COLORS: Record<ShopLinkType, string> = {
  subscribe: "#D97706",
  website: "#0F766E",
  location: "#EA4335",
  instapay: "#5B2C83",
  vodafone_cash: "#E60000",
  etisalat_cash: "#6CB33F",
  orange_cash: "#FF7900",
  we_pay: "#5C2D91",
  whatsapp: "#25D366",
  phone: "#2563EB",
  complaint: "#DC2626",
  facebook: "#1877F2",
  instagram: "#E1306C",
  tiktok: "#111111",
  maps: "#EA4335",
  other: "#64748B",
};

export const SHOP_LINK_NAMES: Record<ShopLinkType, LocalizedString> = {
  subscribe: { ar: "اشترك عشان يوصلك جديدنا", en: "Get our latest updates" },
  website: { ar: "موقع الحجز", en: "Booking website" },
  location: { ar: "مكان المحل", en: "Our location" },
  instapay: { ar: "انستاباي", en: "InstaPay" },
  vodafone_cash: { ar: "فودافون كاش", en: "Vodafone Cash" },
  etisalat_cash: { ar: "اتصالات كاش", en: "e& Cash" },
  orange_cash: { ar: "أورنج كاش", en: "Orange Cash" },
  we_pay: { ar: "WE Pay", en: "WE Pay" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  phone: { ar: "اتصل بينا", en: "Call us" },
  complaint: { ar: "الشكاوى", en: "Complaints" },
  facebook: { ar: "فيسبوك", en: "Facebook" },
  instagram: { ar: "انستجرام", en: "Instagram" },
  tiktok: { ar: "تيك توك", en: "TikTok" },
  maps: { ar: "اللوكيشن", en: "Location" },
  other: { ar: "لينك", en: "Link" },
};

/**
 * A safe http(s) address from what the owner typed ("facebook.com/x" gets
 * https://). Anything else (javascript:, spaces, no dot) → null.
 */
export function safeWebUrl(value: string): string | null {
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;
  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Where each automatic card goes; missing / empty = the shop has none. */
export type ShopAutoLinkTargets = Partial<Record<ShopAutoLinkType, string | null>>;

/**
 * The cards the links page shows, in order: the saved cards, with automatic
 * ones filled in from the shop data. Automatic cards never saved yet (a new
 * page, or a social link added later) come first. Hidden cards and automatic
 * cards with nothing behind them are left out.
 */
export function linksPageCards(saved: ShopLink[], targets: ShopAutoLinkTargets): ShopLink[] {
  const savedAuto = new Set(saved.filter((link) => link.auto).map((link) => link.type));
  const fresh: ShopLink[] = SHOP_AUTO_LINK_TYPES.filter((type) => !savedAuto.has(type)).map((type) => ({
    id: `auto-${type}`,
    type,
    title: { ar: "", en: "" },
    value: "",
    href: null,
    active: true,
    auto: true,
  }));
  return [...fresh, ...saved]
    .map((link) => {
      if (!link.auto) return link;
      // Changed on the links page only: that wins over the shop data.
      if (link.href) return link;
      const target = targets[link.type as ShopAutoLinkType];
      return target ? { ...link, href: target } : null;
    })
    .filter((link): link is ShopLink => link !== null && link.active);
}
