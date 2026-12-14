"use client";

import { useLocale } from "@/providers/LocaleProvider";
import { Reveal } from "@/components/ui/Reveal";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { pickLocale } from "@/lib/shops/types";
import { getBarberUi } from "@/themes/barber/ui";
import { getNoelCopy } from "./copy";

type NoelGiftsProps = {
  shop: ShopWebsiteData;
};

const BOX_COLORS = ["var(--nl-red)", "var(--nl-gold)", "#2f8a5f"];

/**
 * About section: shop story + highlights shown as wrapped gift boxes.
 */
export function NoelGifts({ shop }: NoelGiftsProps) {
  const { locale } = useLocale();
  const ui = getBarberUi(locale);
  const nl = getNoelCopy(locale);
  const { about } = shop;

  return (
    <section
      id="gifts"
      className="relative border-y border-[var(--nl-line)] bg-[var(--nl-deep)] py-20 lg:py-28"
    >
      <div className="noel-cane absolute inset-x-0 top-0 h-1.5" aria-hidden />

      <div className="noel-shell">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <p className="noel-eyebrow">{ui.aboutBadge}</p>
            <h2 className="noel-display mt-4 text-4xl text-[var(--nl-snow)] sm:text-5xl">
              {pickLocale(about.title, locale)}
            </h2>
            <p className="mt-6 text-base leading-[1.85] text-[var(--nl-soft)] sm:text-lg">
              {pickLocale(about.body, locale)}
            </p>
            <p className="mt-6 inline-flex rounded-full border border-[var(--nl-red)]/50 bg-[var(--nl-red)]/15 px-4 py-2 text-[0.68rem] font-bold tracking-[0.14em] text-[#ff9aa0] uppercase">
              {nl.book}
            </p>
          </Reveal>

          <ul className="grid gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-1 lg:gap-3">
            {about.highlights.map((item, index) => {
              const box = BOX_COLORS[index % BOX_COLORS.length];
              return (
                <Reveal key={item.id} delay={index * 80}>
                  <li className="group flex gap-4 rounded-2xl border border-[var(--nl-line)] bg-[var(--nl-panel)]/80 p-4 transition-colors hover:border-[var(--nl-gold)]/50 sm:flex-col lg:flex-row lg:items-center lg:p-5">
                    {/* Gift box: colored square with a white ribbon cross + bow */}
                    <span
                      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-md sm:h-16 sm:w-16"
                      style={{ background: box }}
                      aria-label={`${nl.gift} ${index + 1}`}
                    >
                      <span className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-white/85" />
                      <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 bg-white/85" />
                      <span className="absolute -top-2.5 left-1/2 flex -translate-x-1/2 gap-0.5" aria-hidden>
                        <span className="h-3 w-3.5 rounded-full border-2 border-white/90" />
                        <span className="h-3 w-3.5 rounded-full border-2 border-white/90" />
                      </span>
                      <span className="noel-display relative rounded bg-[var(--nl-night)]/70 px-1 text-sm text-white">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[var(--nl-snow)] sm:text-lg">
                        {pickLocale(item.title, locale)}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--nl-muted)]">
                        {pickLocale(item.description, locale)}
                      </p>
                    </div>
                  </li>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
