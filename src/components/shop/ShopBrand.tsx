"use client";

import { useEffect, useState } from "react";
import type { ShopWebsiteData } from "@/lib/shops/types";
import { cn } from "@/lib/utils/cn";

type LogoMask = { url: string; ratio: number };

const masks = new Map<string, Promise<LogoMask | null>>();

/**
 * The receipt logo is a black-on-white PNG. Turn it into a see-through mask:
 * white → fully transparent, black → solid. The header then paints it with
 * the template's own text colour (white on dark templates, dark on light).
 */
function loadLogoMask(src: string): Promise<LogoMask | null> {
  let request = masks.get(src);
  if (!request) {
    request = new Promise<LogoMask | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const width = img.naturalWidth;
          const height = img.naturalHeight;
          if (!width || !height) return resolve(null);
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          const pixels = ctx.getImageData(0, 0, width, height);
          const d = pixels.data;
          for (let o = 0; o < d.length; o += 4) {
            const lum = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
            // Dark = logo, light = background; keep any transparency it had.
            d[o + 3] = Math.round(((255 - lum) * d[o + 3]) / 255);
            d[o] = d[o + 1] = d[o + 2] = 0;
          }
          ctx.putImageData(pixels, 0, 0);
          resolve({ url: canvas.toDataURL("image/png"), ratio: width / height });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    masks.set(src, request);
  }
  return request;
}

type ShopBrandProps = {
  shop: ShopWebsiteData;
  /** The shop name, already in the page language. */
  name: string;
  /** Size of the logo (height); its colour comes from the parent's text colour. */
  logoClassName?: string;
};

/**
 * Header brand: the shop logo when the shop turned it on in the platform
 * (shop.logoUrl), otherwise the shop name as text. Falls back to the name
 * if the logo can't be loaded.
 */
export function ShopBrand({ shop, name, logoClassName }: ShopBrandProps) {
  const src = shop.logoUrl ?? null;
  // Per logo URL: value null = failed; nothing yet = still loading.
  const [mask, setMask] = useState<{ src: string; value: LogoMask | null } | null>(null);

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    loadLogoMask(src).then((value) => {
      if (!cancelled) setMask({ src, value });
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!src) return <>{name}</>;

  const ready = mask?.src === src ? mask.value : undefined;

  // Still loading: keep the header height without flashing the name.
  if (ready === undefined) {
    return (
      <span
        className={cn("block h-10 w-24 sm:h-11", logoClassName)}
        aria-label={name}
      />
    );
  }

  if (ready === null) return <>{name}</>;

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn(
        "block h-10 max-w-[55vw] bg-current sm:h-11 sm:max-w-[16rem]",
        logoClassName,
      )}
      style={{
        aspectRatio: String(ready.ratio),
        WebkitMaskImage: `url(${ready.url})`,
        maskImage: `url(${ready.url})`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}
