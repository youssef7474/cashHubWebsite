"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { RulesPalette } from "@/lib/shops/rules-palette";
import type { Locale } from "@/lib/i18n";
import {
  subscribeToShopUpdates,
  type SubscribeResult,
} from "@/lib/links/actions";

const COPY = {
  ar: {
    title: "اشترك عشان يوصلك جديدنا",
    subtitle: "اكتب اسمك ورقم موبايلك، وهنبعتلك العروض والجديد عندنا.",
    name: "الاسم",
    namePlaceholder: "اكتب اسمك",
    phone: "رقم الموبايل",
    submit: "اشترك",
    sending: "جاري الحفظ…",
    close: "إغلاق",
    done: "تم الاشتراك، شكراً لك!",
    already: "أنت مشترك بالفعل، شكراً لك!",
    invalid_name: "اكتب اسمك.",
    invalid_phone: "اكتب رقم موبايل صحيح.",
    closed: "الاشتراك مش متاح دلوقتي.",
    error: "حصلت مشكلة، حاول تاني.",
  },
  en: {
    title: "Get our latest updates",
    subtitle:
      "Type your name and mobile number and we'll send you our offers and news.",
    name: "Name",
    namePlaceholder: "Your name",
    phone: "Mobile number",
    submit: "Subscribe",
    sending: "Saving…",
    close: "Close",
    done: "You're subscribed, thank you!",
    already: "You're already subscribed, thank you!",
    invalid_name: "Type your name.",
    invalid_phone: "Type a valid mobile number.",
    closed: "Subscribing isn't available right now.",
    error: "Something went wrong, try again.",
  },
} as const;

type Props = {
  shopId: string;
  locale: Locale;
  palette: RulesPalette;
  onClose: () => void;
};

/** Name + phone form of the links page "get our latest updates" card. */
export function ShopSubscribeModal({
  shopId,
  locale,
  palette,
  onClose,
}: Props) {
  const copy = COPY[locale];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SubscribeResult | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const finished =
    result?.status === "subscribed" || result?.status === "already";

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      setResult(await subscribeToShopUpdates(shopId, name, phone));
    } catch {
      setResult({ status: "error" });
    } finally {
      setSending(false);
    }
  };

  const inputStyle = {
    backgroundColor: palette.background,
    border: `1px solid ${palette.border}`,
    color: palette.text,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscribe-title"
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale}
        className="w-full max-w-md rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl"
        style={{
          backgroundColor: palette.surface,
          color: palette.text,
          border: `1px solid ${palette.border}`,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="subscribe-title" className="text-xl font-bold">
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-m-1 rounded-full p-1.5"
            style={{ color: palette.muted }}
            aria-label={copy.close}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-6 w-6"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {finished ? (
          <div className="py-6 text-center">
            <span
              className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: palette.accent }}
              aria-hidden
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <p className="text-lg font-bold">
              {result.status === "already" ? copy.already : copy.done}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-2xl px-4 py-3 text-base font-bold"
              style={{
                border: `1px solid ${palette.border}`,
                color: palette.text,
              }}
            >
              {copy.close}
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-2 space-y-4">
            <p className="text-sm" style={{ color: palette.muted }}>
              {copy.subtitle}
            </p>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                {copy.name}
              </span>
              <input
                ref={nameRef}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={copy.namePlaceholder}
                maxLength={80}
                autoComplete="name"
                required
                className="w-full rounded-xl px-4 py-3 text-base outline-none"
                style={inputStyle}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                {copy.phone}
              </span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="01xxxxxxxxx"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                maxLength={20}
                required
                className="w-full rounded-xl px-4 py-3 text-base outline-none"
                style={{
                  ...inputStyle,
                  textAlign: locale === "ar" ? "right" : "left",
                }}
              />
            </label>

            {result ? (
              <p
                className="rounded-xl px-3 py-2 text-sm font-semibold"
                role="alert"
                style={{
                  backgroundColor: "rgb(220 38 38 / 0.12)",
                  color: "#dc2626",
                }}
              >
                {copy[result.status]}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-2xl px-4 py-3 text-base font-bold transition-opacity disabled:opacity-60"
              style={{
                backgroundColor: palette.accent,
                color: palette.background,
              }}
            >
              {sending ? copy.sending : copy.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
