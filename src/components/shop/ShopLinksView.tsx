"use client";

import Link from "next/link";
import { useLocale } from "@/providers/LocaleProvider";
import type { RulesPalette } from "@/lib/shops/rules-palette";
import type { ShopLink } from "@/lib/shops/links";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { pickLocale } from "@/lib/shops/types";
import { ShopBrand } from "./ShopBrand";
import { ShopLinksList } from "./ShopLinksList";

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

type Props = {
  shop: Pick<ShopWebsiteData, "id" | "name" | "logoUrl" | "logoColorUrl">;
  links: ShopLink[];
  palette: RulesPalette;
  mainPath: string;
};

/**
 * The links page body, in the page language (follows the header's language
 * switch on bilingual websites). The logo shows instead of the name when
 * the shop turned "show logo" on.
 */
export function ShopLinksView({ shop, links, palette, mainPath }: Props) {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const shopName = pickLocale(shop.name, locale);

  return (
    <main
      className="px-4 py-12 sm:py-16"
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
            <ShopBrand shop={shop} name={shopName} logoClassName="mx-auto" />
          </h1>
          <div className="mx-auto mt-4 h-px w-16" style={{ backgroundColor: palette.accent }} />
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
