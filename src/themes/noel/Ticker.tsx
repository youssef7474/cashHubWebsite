"use client";

import { useLocale } from "@/providers/LocaleProvider";
import { getNoelCopy } from "./copy";

export function NoelTicker() {
  const { locale } = useLocale();
  const t = getNoelCopy(locale);
  const items = [t.newYear, t.book, t.pride, t.newYear, t.book, t.pride];

  return (
    <div
      className="relative z-[60] overflow-hidden border-b border-[var(--nl-line)] bg-[var(--nl-red)] text-white"
      aria-hidden
    >
      {/* LTR track so the loop scrolls the same way in Arabic and English */}
      <div className="noel-ticker-track py-2" dir="ltr">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center gap-8 px-4">
            {items.map((item, i) => (
              <span
                key={`${copy}-${i}`}
                className="flex shrink-0 items-center gap-8 text-[0.7rem] font-extrabold tracking-[0.18em] uppercase"
              >
                <span>{item}</span>
                <span className="text-[var(--nl-gold-soft)]">❄</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
