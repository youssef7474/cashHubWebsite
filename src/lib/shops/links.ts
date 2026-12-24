import type { LocalizedString } from "./types";

/**
 * Links page (shop_website_configs.links): the card types. Keep the keys in
 * step with the platform's src/features/Website/websiteLinks.js.
 */
export const SHOP_LINK_TYPES = [
  "instapay",
  "vodafone_cash",
  "etisalat_cash",
  "orange_cash",
  "we_pay",
  "whatsapp",
  "phone",
  "facebook",
  "instagram",
  "tiktok",
  "maps",
  "other",
] as const;

export type ShopLinkType = (typeof SHOP_LINK_TYPES)[number];

export type ShopLink = {
  id: string;
  type: ShopLinkType;
  /** What the owner typed as the card's name; empty = the type's name shows. */
  title: LocalizedString;
  /** The link or number as typed. */
  value: string;
  /** Where tapping goes; null = tapping copies `value` (wallet numbers…). */
  href: string | null;
};

/** Brand-ish colour of each card type (the icon's circle). */
export const SHOP_LINK_COLORS: Record<ShopLinkType, string> = {
  instapay: "#5B2C83",
  vodafone_cash: "#E60000",
  etisalat_cash: "#6CB33F",
  orange_cash: "#FF7900",
  we_pay: "#5C2D91",
  whatsapp: "#25D366",
  phone: "#2563EB",
  facebook: "#1877F2",
  instagram: "#E1306C",
  tiktok: "#111111",
  maps: "#EA4335",
  other: "#64748B",
};

export const SHOP_LINK_NAMES: Record<ShopLinkType, LocalizedString> = {
  instapay: { ar: "انستاباي", en: "InstaPay" },
  vodafone_cash: { ar: "فودافون كاش", en: "Vodafone Cash" },
  etisalat_cash: { ar: "اتصالات كاش", en: "e& Cash" },
  orange_cash: { ar: "أورنج كاش", en: "Orange Cash" },
  we_pay: { ar: "WE Pay", en: "WE Pay" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  phone: { ar: "اتصل بينا", en: "Call us" },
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
