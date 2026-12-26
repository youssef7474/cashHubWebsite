"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { RulesPalette } from "@/lib/shops/rules-palette";
import {
  SHOP_LINK_COLORS,
  SHOP_LINK_NAMES,
  type ShopLink,
  type ShopLinkType,
} from "@/lib/shops/links";
import type { Locale } from "@/lib/i18n";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "./social-icons";
import { ShopSubscribeModal } from "./ShopSubscribeModal";

const COPY = {
  ar: {
    tapToSubscribe: "سجل اسمك ورقمك",
    tapToCopy: "اضغط لنسخ الرقم",
    tapToOpen: "اضغط للفتح",
    tapToCall: "اضغط للاتصال",
    copied: "تم النسخ ✓",
    copyFailed: "انسخ الرقم بإيدك",
  },
  en: {
    tapToSubscribe: "Leave your name and number",
    tapToCopy: "Tap to copy the number",
    tapToOpen: "Tap to open",
    tapToCall: "Tap to call",
    copied: "Copied ✓",
    copyFailed: "Copy the number by hand",
  },
} as const;

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="h-6 w-6"
    >
      {children}
    </svg>
  );
}

const WalletIcon = () => (
  <Svg>
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
    <rect x="4" y="8" width="16" height="11" rx="2.5" />
    <path d="M16 13.5h.01" strokeWidth="3" />
  </Svg>
);
const MoneyIcon = () => (
  <Svg>
    <rect x="3" y="6" width="18" height="12" rx="2.5" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6.5 9.5v.01M17.5 14.5v.01" strokeWidth="3" />
  </Svg>
);
const PhoneIcon = () => (
  <Svg>
    <path d="M5 4h3l1.5 4-2 1.5a11 11 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />
  </Svg>
);
const PinIcon = () => (
  <Svg>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" />
    <circle cx="12" cy="10" r="2.3" />
  </Svg>
);
const GlobeIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" />
  </Svg>
);
const BellIcon = () => (
  <Svg>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5Z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </Svg>
);
const ComplaintIcon = () => (
  <Svg>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z" />
    <path d="M12 7.5v4M12 13.5v.01" />
  </Svg>
);
const LinkIcon = () => (
  <Svg>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Svg>
);
const CopyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden
    className="h-5 w-5"
  >
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </svg>
);
const OpenIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    aria-hidden
    className="h-5 w-5 rtl:-scale-x-100"
  >
    <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </svg>
);

function TypeIcon({ type }: { type: ShopLinkType }) {
  const social = "h-6 w-6";
  switch (type) {
    case "facebook":
      return <FacebookIcon className={social} />;
    case "instagram":
      return <InstagramIcon className={social} />;
    case "tiktok":
      return <TikTokIcon className={social} />;
    case "whatsapp":
      return <WhatsAppIcon className={social} />;
    case "instapay":
      return <MoneyIcon />;
    case "vodafone_cash":
    case "etisalat_cash":
    case "orange_cash":
    case "we_pay":
      return <WalletIcon />;
    case "phone":
      return <PhoneIcon />;
    case "complaint":
      return <ComplaintIcon />;
    case "maps":
    case "location":
      return <PinIcon />;
    case "subscribe":
      return <BellIcon />;
    case "website":
      return <GlobeIcon />;
    default:
      return <LinkIcon />;
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older phones / non-https: the hidden textarea way.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

type Props = {
  /** For the subscribe card (saves the client in this shop). */
  shopId: string;
  links: ShopLink[];
  locale: Locale;
  palette: RulesPalette;
};

/** The links page cards: tap opens the link / app, or copies the number. */
export function ShopLinksList({ shopId, links, locale, palette }: Props) {
  const copy = COPY[locale];
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const closeSubscribe = useCallback(() => setSubscribeOpen(false), []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onCopy = async (link: ShopLink) => {
    const ok = await copyText(link.value);
    setCopied({ id: link.id, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2200);
  };

  return (
    <>
      <ul className="space-y-3">
        {links.map((link) => {
          const name =
            link.title[locale] ||
            link.title[locale === "ar" ? "en" : "ar"] ||
            SHOP_LINK_NAMES[link.type][locale];
          const isCall = link.href?.startsWith("tel:") ?? false;
          // The shop main page opens in the same tab.
          const isInternal = link.href?.startsWith("/") ?? false;
          const wasCopied = copied?.id === link.id;
          const isSubscribe = link.type === "subscribe";
          // Numbers / InstaPay addresses show under the name so they can be read too.
          const subtitle = isSubscribe
            ? copy.tapToSubscribe
            : wasCopied
              ? copied.ok
                ? copy.copied
                : copy.copyFailed
              : link.href === null || isCall
                ? link.value
                : copy.tapToOpen;

          const body = (
            <>
              <span
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: SHOP_LINK_COLORS[link.type] }}
              >
                <TypeIcon type={link.type} />
              </span>
              <span className="min-w-0 flex-1 text-start">
                <span className="block truncate text-lg font-bold">{name}</span>
                <span
                  className="mt-0.5 block truncate text-sm"
                  dir={link.href === null || isCall ? "ltr" : undefined}
                  style={{
                    color:
                      wasCopied && copied.ok ? palette.accent : palette.muted,
                    textAlign:
                      locale === "ar" && (link.href === null || isCall)
                        ? "right"
                        : undefined,
                  }}
                >
                  {subtitle}
                </span>
              </span>
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{
                  border: `1px solid ${palette.border}`,
                  color: palette.accent,
                }}
                aria-hidden
              >
                {isSubscribe ? (
                  <BellIcon />
                ) : link.href === null ? (
                  <CopyIcon />
                ) : isCall ? (
                  <PhoneIcon />
                ) : (
                  <OpenIcon />
                )}
              </span>
            </>
          );

          const className =
            "flex w-full items-center gap-4 rounded-2xl p-4 transition-transform duration-150 active:scale-[0.98] hover:-translate-y-0.5";
          const style = {
            backgroundColor: palette.surface,
            border: `1px solid ${wasCopied && copied.ok ? palette.accent : palette.border}`,
            color: palette.text,
          };

          return (
            <li key={link.id}>
              {isSubscribe ? (
                <button
                  type="button"
                  onClick={() => setSubscribeOpen(true)}
                  className={className}
                  style={style}
                  aria-haspopup="dialog"
                >
                  {body}
                </button>
              ) : link.href === null ? (
                <button
                  type="button"
                  onClick={() => onCopy(link)}
                  className={className}
                  style={style}
                  aria-label={`${name} — ${copy.tapToCopy}`}
                >
                  {body}
                </button>
              ) : (
                <a
                  href={link.href}
                  className={className}
                  style={style}
                  {...(isCall
                    ? { "aria-label": `${name} — ${copy.tapToCall}` }
                    : isInternal
                      ? {}
                      : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {subscribeOpen ? (
        <ShopSubscribeModal
          shopId={shopId}
          locale={locale}
          palette={palette}
          onClose={closeSubscribe}
        />
      ) : null}
    </>
  );
}
