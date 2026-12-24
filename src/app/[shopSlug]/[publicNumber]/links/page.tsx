import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  SubscriptionEnded,
  WebsiteFeatureUnavailable,
} from "@/components/shop/ShopUnavailable";
import { ShopLinksView } from "@/components/shop/ShopLinksView";
import { ShopThemeFrame } from "@/components/shop/ShopThemeFrame";
import { LocaleProvider } from "@/providers/LocaleProvider";
import { getShopWebsite } from "@/lib/shops/get-shop-from-supabase";
import { getRulesPalette } from "@/lib/shops/rules-palette";
import { linksPageCards, safeWebUrl } from "@/lib/shops/links";
import {
  isShopSubscriptionExpired,
  isShopWebsiteFeatureEnabled,
  pickLocale,
} from "@/lib/shops/types";

type LinksPageProps = {
  params: Promise<{
    shopSlug: string;
    publicNumber: string;
  }>;
};

const COPY = {
  ar: {
    badge: "روابطنا",
    subtitle: "كل طرق التواصل والدفع معانا في مكان واحد.",
  },
  en: {
    badge: "Our links",
    subtitle: "All the ways to reach us and pay us, in one place.",
  },
} as const;

function shopPath(shopSlug: string, publicNumber: string) {
  let decodedSlug = shopSlug;
  try {
    decodedSlug = decodeURIComponent(shopSlug);
  } catch {
    // Keep the original route value if it is not valid percent-encoding.
  }
  return `/${encodeURIComponent(decodedSlug)}/${encodeURIComponent(publicNumber)}`;
}

export async function generateMetadata({
  params,
}: LinksPageProps): Promise<Metadata> {
  const { shopSlug, publicNumber } = await params;
  const shop = await getShopWebsite(shopSlug, publicNumber);

  if (!shop || !shop.linksPage) return { title: "المتجر غير موجود" };

  if (isShopSubscriptionExpired(shop) || !isShopWebsiteFeatureEnabled(shop)) {
    return { title: "CashHub", robots: { index: false, follow: false } };
  }

  const locale = shop.languageMode === "en" ? "en" : "ar";
  const name = pickLocale(shop.name, locale);
  return {
    title: { absolute: `${COPY[locale].badge} — ${name}` },
    description: COPY[locale].subtitle,
  };
}

/**
 * The shop's links page (shop_website_configs.links_page): only link cards —
 * InstaPay, wallets, social media… — in its website template's colors.
 * Not found while the shop has it turned off.
 */
export default async function ShopLinksPage({ params }: LinksPageProps) {
  const { shopSlug, publicNumber } = await params;
  const shop = await getShopWebsite(shopSlug, publicNumber);

  if (!shop || !shop.linksPage) notFound();

  // Closed exactly like the shop's main page.
  if (isShopSubscriptionExpired(shop)) return <SubscriptionEnded />;
  if (!isShopWebsiteFeatureEnabled(shop)) return <WebsiteFeatureUnavailable />;

  const palette = getRulesPalette(shop.templateId);
  const mainPath = shopPath(shopSlug, publicNumber);
  // Saved cards + the ones made from the shop data (website, social, WhatsApp).
  const links = linksPageCards(shop.links ?? [], {
    website: mainPath,
    facebook: safeWebUrl(shop.contact.facebook ?? ""),
    instagram: safeWebUrl(shop.contact.instagram ?? ""),
    tiktok: safeWebUrl(shop.contact.tiktok ?? ""),
    whatsapp: shop.contact.whatsapp ? `https://wa.me/${shop.contact.whatsapp}` : null,
    // The map pin from the platform profile page, else a map link typed in the settings.
    location: shop.contact.coordinates
      ? `https://www.google.com/maps/search/?api=1&query=${shop.contact.coordinates.lat},${shop.contact.coordinates.lng}`
      : safeWebUrl(shop.contact.mapUrl ?? ""),
    // Opens the name + phone form, not a link.
    subscribe: "#subscribe",
  });

  // The website's own header and footer around the links.
  const page = (
    <ShopThemeFrame shop={shop} mainPath={mainPath}>
      <ShopLinksView
        shop={{ id: shop.id, name: shop.name, logoUrl: shop.logoUrl, logoColorUrl: shop.logoColorUrl }}
        links={links}
        palette={palette}
        mainPath={mainPath}
      />
    </ShopThemeFrame>
  );

  // Same as the main page: one-language websites stay in that language.
  if (shop.languageMode === "bilingual") return page;
  return <LocaleProvider forcedLocale={shop.languageMode}>{page}</LocaleProvider>;
}
