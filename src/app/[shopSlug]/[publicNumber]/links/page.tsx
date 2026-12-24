import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SubscriptionEnded,
  WebsiteFeatureUnavailable,
} from "@/components/shop/ShopUnavailable";
import { ShopBrand } from "@/components/shop/ShopBrand";
import { ShopLinksList } from "@/components/shop/ShopLinksList";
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
    empty: "لا توجد روابط بعد.",
    back: "العودة إلى الموقع",
  },
  en: {
    badge: "Our links",
    subtitle: "All the ways to reach us and pay us, in one place.",
    empty: "No links yet.",
    back: "Back to the website",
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

  const locale = shop.languageMode === "en" ? "en" : "ar";
  const copy = COPY[locale];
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
  const shopName = pickLocale(shop.name, locale);

  return (
    <main
      className="min-h-screen px-4 py-12 sm:py-20"
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      style={{ backgroundColor: palette.background, color: palette.text }}
    >
      <div className="mx-auto w-full max-w-md">
        <header className="mb-8 text-center">
          <span
            className="inline-block rounded-full px-4 py-1 text-sm font-semibold"
            style={{ border: `1px solid ${palette.accent}`, color: palette.accent }}
          >
            {copy.badge}
          </span>
          <h1 className="mt-4 flex justify-center text-3xl font-bold tracking-tight sm:text-4xl">
            <ShopBrand
              shop={{ logoUrl: shop.logoUrl, logoColorUrl: shop.logoColorUrl }}
              name={shopName}
              logoClassName="mx-auto"
            />
          </h1>
          <div
            className="mx-auto mt-4 h-px w-16"
            style={{ backgroundColor: palette.accent }}
          />
          <p className="mt-4 text-base" style={{ color: palette.muted }}>
            {copy.subtitle}
          </p>
        </header>

        {links.length === 0 ? (
          <p
            className="rounded-2xl p-6 text-center"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              color: palette.muted,
            }}
          >
            {copy.empty}
          </p>
        ) : (
          <ShopLinksList shopId={shop.id} links={links} locale={locale} palette={palette} />
        )}

        <div className="mt-8 text-center">
          <Link
            href={mainPath}
            className="text-sm font-semibold underline-offset-4 hover:underline"
            style={{ color: palette.accent }}
          >
            {copy.back}
          </Link>
        </div>
      </div>
    </main>
  );
}
