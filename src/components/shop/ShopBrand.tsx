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

type ColorLogo = {
  url: string;
  width: number;
  height: number;
  /** A good part of it is very dark / very light: lost on a header like that. */
  dark: boolean;
  light: boolean;
};

const colorLogos = new Map<string, Promise<ColorLogo | null>>();

/** The logo in its own colours (already see-through). Null if it can't load. */
function loadColorLogo(src: string): Promise<ColorLogo | null> {
  let request = colorLogos.get(src);
  if (!request) {
    request = new Promise<ColorLogo | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const width = img.naturalWidth;
          const height = img.naturalHeight;
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx || !width || !height) return resolve(null);
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, width, height).data;
          let visible = 0;
          let dark = 0;
          let light = 0;
          for (let o = 0; o < d.length; o += 4) {
            if (d[o + 3] < 128) continue;
            const lum = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
            visible++;
            if (lum < 70) dark++;
            else if (lum > 215) light++;
          }
          resolve({
            url: src,
            width,
            height,
            dark: dark > visible * 0.15,
            light: light > visible * 0.15,
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    colorLogos.set(src, request);
  }
  return request;
}

/** Light header text means a dark header. The canvas reads any CSS colour. */
function hasLightText(element: Element): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = getComputedStyle(element).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return 0.299 * r + 0.587 * g + 0.114 * b > 128;
}

function ColorLogoImage({
  logo,
  name,
  className,
}: {
  logo: ColorLogo;
  name: string;
  className?: string;
}) {
  const [outline, setOutline] = useState<string | null>(null);

  // A thin outline, only when part of the logo would be lost on this header.
  const measure = (element: HTMLImageElement | null) => {
    if (!element) return;
    const onDark = hasLightText(element);
    setOutline(onDark ? (logo.dark ? "#fff" : null) : logo.light ? "#000" : null);
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={measure}
      src={logo.url}
      crossOrigin="anonymous"
      alt={name}
      title={name}
      width={logo.width}
      height={logo.height}
      className={cn(
        "block h-10 w-auto max-w-[55vw] object-contain sm:h-11 sm:max-w-[16rem]",
        className,
      )}
      style={
        outline
          ? { filter: `drop-shadow(0 0 1px ${outline}) drop-shadow(0 0 1px ${outline})` }
          : undefined
      }
    />
  );
}

type ShopBrandProps = {
  /** Only the logo fields are read. */
  shop: Pick<ShopWebsiteData, "logoUrl" | "logoColorUrl">;
  /** The shop name, already in the page language. */
  name: string;
  /** Extra classes for the logo. Without a colour copy it takes the parent's text colour. */
  logoClassName?: string;
};

/**
 * Header brand: the shop logo when the shop turned it on in the platform
 * (shop.logoUrl), in its real colours when a colour copy was saved
 * (shop.logoColorUrl); otherwise the shop name as text. Falls back to the name
 * if the logo can't be loaded.
 */
export function ShopBrand({ shop, name, logoClassName }: ShopBrandProps) {
  const src = shop.logoUrl ?? null;
  const colorSrc = shop.logoColorUrl ?? null;
  const [color, setColor] = useState<{ src: string; value: ColorLogo | null } | null>(null);
  // Per logo URL: value null = failed; nothing yet = still loading.
  const [mask, setMask] = useState<{ src: string; value: LogoMask | null } | null>(null);

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    (async () => {
      if (colorSrc) {
        const value = await loadColorLogo(colorSrc);
        if (cancelled) return;
        setColor({ src: colorSrc, value });
        if (value) return;
      }
      const value = await loadLogoMask(src);
      if (!cancelled) setMask({ src, value });
    })();
    return () => {
      cancelled = true;
    };
  }, [src, colorSrc]);

  if (!src) return <>{name}</>;

  if (color?.value && color.src === colorSrc) {
    return <ColorLogoImage logo={color.value} name={name} className={logoClassName} />;
  }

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
