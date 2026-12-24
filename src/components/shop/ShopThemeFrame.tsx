"use client";

import type { MouseEvent, ReactNode } from "react";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { BarberHeader } from "@/themes/barber/Header";
import { BarberFooter } from "@/themes/barber/Footer";
import { MidnightHeader } from "@/themes/midnight/Header";
import { MidnightFooter } from "@/themes/midnight/Footer";
import { StudioNav } from "@/themes/studio/Nav";
import { StudioFooter } from "@/themes/studio/Footer";
import { MaisonHeader } from "@/themes/maison/Header";
import { MaisonColophon } from "@/themes/maison/Colophon";
import { KickoffHeader } from "@/themes/kickoff/Header";
import { KickoffFooter } from "@/themes/kickoff/Footer";
import { FleurHeader } from "@/themes/fleur/Header";
import { FleurFooter } from "@/themes/fleur/Footer";
import { WatanHeader } from "@/themes/watan/Header";
import { WatanFooter } from "@/themes/watan/Footer";
import { ParlorHeader } from "@/themes/parlor/Header";
import { ParlorFooter } from "@/themes/parlor/Footer";
import { NoelHeader } from "@/themes/noel/Header";
import { NoelFooter } from "@/themes/noel/Footer";
import "@/themes/studio/studio.css";
import "@/themes/maison/maison.css";
import "@/themes/kickoff/kickoff.css";
import "@/themes/fleur/fleur.css";
import "@/themes/watan/watan.css";
import "@/themes/parlor/parlor.css";
import "@/themes/noel/noel.css";

type Frame = {
  /** The template's own wrapper class (its colours / fonts). */
  className: string;
  Header: (props: { shop: ShopWebsiteData }) => ReactNode;
  Footer: (props: { shop: ShopWebsiteData }) => ReactNode;
  /** The header floats over the page: the content needs room under it. */
  floatingHeader: boolean;
};

const FRAMES: Record<number, Frame> = {
  1: { className: "bg-background text-foreground", Header: BarberHeader, Footer: BarberFooter, floatingHeader: true },
  2: { className: "bg-brand-950 text-brand-100", Header: MidnightHeader, Footer: MidnightFooter, floatingHeader: true },
  3: { className: "studio-theme", Header: StudioNav, Footer: StudioFooter, floatingHeader: true },
  4: { className: "maison-theme", Header: MaisonHeader, Footer: MaisonColophon, floatingHeader: true },
  5: { className: "kickoff-theme", Header: KickoffHeader, Footer: KickoffFooter, floatingHeader: false },
  6: { className: "fleur-theme", Header: FleurHeader, Footer: FleurFooter, floatingHeader: true },
  7: { className: "watan-theme", Header: WatanHeader, Footer: WatanFooter, floatingHeader: false },
  8: { className: "parlor-theme", Header: ParlorHeader, Footer: ParlorFooter, floatingHeader: false },
  9: { className: "noel-theme", Header: NoelHeader, Footer: NoelFooter, floatingHeader: false },
};

type Props = {
  shop: ShopWebsiteData;
  /** The shop's main page, e.g. /my-shop/12. */
  mainPath: string;
  children: ReactNode;
};

/**
 * The shop website's own header and footer (same template, same logo /
 * name) around another page of the shop, like the links page. Their menu
 * links point to parts of the main page (#booking…), so a tap on one goes
 * to that part of the main page.
 */
export function ShopThemeFrame({ shop, mainPath, children }: Props) {
  const frame = FRAMES[shop.templateId] ?? FRAMES[1];
  const { Header, Footer } = frame;

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest("a");
    const href = anchor?.getAttribute("href");
    if (!href?.startsWith("#")) return;
    event.preventDefault();
    window.location.href = href === "#top" ? mainPath : `${mainPath}${href}`;
  };

  return (
    <div
      className={`flex min-h-screen flex-col ${frame.className}`}
      data-template={shop.templateId}
      data-audience={shop.audience}
      onClickCapture={onClickCapture}
    >
      <Header shop={shop} />
      <div className={`flex-1 ${frame.floatingHeader ? "pt-16 lg:pt-20" : ""}`}>{children}</div>
      <Footer shop={shop} />
    </div>
  );
}
