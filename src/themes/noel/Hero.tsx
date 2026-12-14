"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/providers/LocaleProvider";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { isShopReservationFeatureEnabled, pickLocale } from "@/lib/shops/types";
import { getBarberUi } from "@/themes/barber/ui";
import { getNoelCopy, NOEL_NEW_YEAR } from "./copy";
import { NoelLights, NoelSnow, NoelTree } from "./Decor";

type NoelHeroProps = {
  shop: ShopWebsiteData;
};

type Left = { days: number; hours: number; minutes: number } | "done" | null;

function timeLeft(now: number): Left {
  const ms = NOEL_NEW_YEAR.getTime() - now;
  if (ms <= 0) return "done";
  const minutesAll = Math.floor(ms / 60000);
  return {
    days: Math.floor(minutesAll / 1440),
    hours: Math.floor((minutesAll % 1440) / 60),
    minutes: minutesAll % 60,
  };
}

/** Countdown to 1 Jan 2027; after midnight it turns into a greeting. */
function NoelCountdown({ locale }: { locale: "ar" | "en" }) {
  const nl = getNoelCopy(locale);
  // Starts empty so the server HTML and first browser paint match.
  const [left, setLeft] = useState<Left>(null);

  useEffect(() => {
    const tick = () => setLeft(timeLeft(Date.now()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (left === null) return <div className="h-[4.75rem]" aria-hidden />;

  if (left === "done") {
    return (
      <p className="noel-in inline-flex items-center gap-2 rounded-full border border-[var(--nl-gold)]/50 bg-[var(--nl-gold)]/10 px-5 py-3 text-base font-extrabold text-[var(--nl-gold-soft)]">
        🎉 {nl.happyNewYear}
      </p>
    );
  }

  const parts = [
    { value: left.days, label: nl.days },
    { value: left.hours, label: nl.hours },
    { value: left.minutes, label: nl.minutes },
  ];

  return (
    <div className="noel-in">
      <p className="text-[0.65rem] font-bold tracking-[0.22em] text-[var(--nl-muted)] uppercase">
        {nl.countdownTitle}
      </p>
      <div className="mt-2 flex gap-2">
        {parts.map((p) => (
          <div
            key={p.label}
            className="flex min-w-[4.25rem] flex-col items-center border border-[var(--nl-line)] bg-[var(--nl-panel)]/80 px-3 py-2"
          >
            <span className="font-mono text-2xl font-bold text-[var(--nl-gold)]">
              {String(p.value).padStart(2, "0")}
            </span>
            <span className="text-[0.6rem] font-bold tracking-[0.14em] text-[var(--nl-soft)] uppercase">
              {p.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NoelHero({ shop }: NoelHeroProps) {
  const { locale } = useLocale();
  const ui = getBarberUi(locale);
  const nl = getNoelCopy(locale);

  return (
    <section
      id="top"
      className="relative flex min-h-[min(92svh,820px)] flex-col justify-end overflow-hidden pb-14 pt-10 lg:justify-center lg:pb-20 lg:pt-16"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 55% at 50% 0%, rgb(226 184 75 / 0.16), transparent 55%), radial-gradient(ellipse 90% 70% at 85% 100%, rgb(200 50 59 / 0.22), transparent 55%), linear-gradient(180deg, #123527 0%, #0b1f17 60%, #07160f 100%)",
          }}
        />
        <div className="noel-pattern absolute inset-0 opacity-70" />
        <div className="noel-glow absolute -top-24 left-1/2 h-64 w-[70%] -translate-x-1/2 rounded-full bg-[var(--nl-gold)]/15 blur-3xl" />
        <NoelLights className="absolute inset-x-0 top-0" count={22} />

        {/* Big outlined 2027 + tree, opposite the headline on desktop.
            Below lg it is rendered in the content flow instead (see below),
            so it can never sit on top of the text on short phones. */}
        <div className="absolute inset-y-0 end-[5%] hidden flex-col items-center justify-center lg:flex">
          <NoelTree className="h-32 w-28 text-[var(--nl-gold)]/80" />
          <span className="noel-year mt-1 text-[12rem] leading-none">
            2027
          </span>
        </div>

        <NoelSnow />

        {/* Snow drift along the bottom edge */}
        <div
          className="absolute inset-x-0 bottom-0 h-10"
          style={{
            background:
              "radial-gradient(60px 22px at 10% 100%, #fff 98%, transparent), radial-gradient(90px 26px at 35% 100%, #fff 98%, transparent), radial-gradient(70px 20px at 62% 100%, #fff 98%, transparent), radial-gradient(100px 28px at 90% 100%, #fff 98%, transparent)",
            opacity: 0.9,
          }}
        />
      </div>

      <div className="noel-shell relative z-10">
        <div
          className="pointer-events-none mb-6 flex flex-col items-center lg:hidden"
          aria-hidden
        >
          <NoelTree className="h-12 w-11 text-[var(--nl-gold)]/80 sm:h-20 sm:w-16" />
          <span className="noel-year mt-1 text-[4.5rem] leading-none sm:text-[8rem]">
            2027
          </span>
        </div>

        <p className="noel-in inline-flex items-center gap-2.5 rounded-full border border-[var(--nl-gold)]/50 bg-[var(--nl-gold)]/10 px-4 py-1.5 text-sm font-bold text-[var(--nl-gold-soft)]">
          <span aria-hidden>🎄</span>
          {nl.hero}
        </p>

        <h1 className="noel-in noel-in-1 noel-display mt-6 max-w-[16ch] text-[clamp(3rem,12vw,7rem)] text-[var(--nl-snow)]">
          {pickLocale(shop.hero?.title ?? shop.name, locale)}
        </h1>

        <p className="noel-in noel-in-2 mt-5 max-w-xl text-lg font-medium leading-relaxed text-[var(--nl-soft)] sm:text-xl">
          {pickLocale(shop.hero?.subtitle ?? shop.tagline, locale)}
        </p>

        <div className="mt-7">
          <NoelCountdown locale={locale} />
        </div>

        <div className="noel-in noel-in-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          {isShopReservationFeatureEnabled(shop) ? (
            <a href="#booking" className="noel-btn noel-btn-red">
              {(shop.hero && pickLocale(shop.hero.ctaText, locale)) ||
                ui.heroCta}
            </a>
          ) : null}
          <a href="#gifts" className="noel-btn noel-btn-ghost">
            {ui.heroSecondary}
          </a>
        </div>
      </div>
    </section>
  );
}
