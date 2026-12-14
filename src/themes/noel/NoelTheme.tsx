"use client";

import type { ShopWebsiteData } from "@/lib/shops/types";
import { NoelHeader } from "./Header";
import { NoelTicker } from "./Ticker";
import { NoelHero } from "./Hero";
import { NoelGifts } from "./Gifts";
import { NoelBooking } from "./Booking";
import { NoelVisit } from "./Visit";
import { NoelFooter } from "./Footer";
import { ShopFaqSection } from "@/components/shop/ShopFaq";
import "./noel.css";

type NoelThemeProps = {
  shop: ShopWebsiteData;
};

/**
 * Template 9 — Noel (نويل)
 * Christmas & New Year 2027 edition in pine green, holly red, gold and snow:
 * ticker → header → hero (snow, lights, 2027 countdown) → gifts → booking → FAQ → visit
 */
export function NoelTheme({ shop }: NoelThemeProps) {
  return (
    <div
      className="noel-theme"
      data-template="9"
      data-audience={shop.audience}
    >
      <NoelTicker />
      <NoelHeader shop={shop} />
      <main>
        <NoelHero shop={shop} />
        <NoelGifts shop={shop} />
        <NoelBooking shop={shop} />
        <ShopFaqSection shop={shop} variant="noel" />
        <NoelVisit shop={shop} />
      </main>
      <NoelFooter shop={shop} />
    </div>
  );
}
