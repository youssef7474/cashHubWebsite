const COPY = {
  ar: {
    day: "حجوزات العيد ورأس السنة",
    book: "احجز قبل زحمة راس السنة",
    pride: "إطلالة جديدة لسنة جديدة",
    newYear: "سنة جديدة سعيدة 2027",
    hero: "نسخة الكريسماس ورأس السنة",
    countdownTitle: "باقي على 2027",
    days: "يوم",
    hours: "ساعة",
    minutes: "دقيقة",
    happyNewYear: "كل سنة وانت طيب — أهلاً 2027",
    gift: "هدية",
  },
  en: {
    day: "Holiday & New Year bookings",
    book: "Book before the New Year rush",
    pride: "A fresh look for a fresh year",
    newYear: "Happy New Year 2027",
    hero: "Christmas & New Year edition",
    countdownTitle: "Countdown to 2027",
    days: "Days",
    hours: "Hours",
    minutes: "Min",
    happyNewYear: "Happy New Year — welcome 2027",
    gift: "Gift",
  },
} as const;

export function getNoelCopy(locale: "ar" | "en") {
  return COPY[locale];
}

/** Local midnight that starts the new year the template celebrates. */
export const NOEL_NEW_YEAR = new Date(2027, 0, 1, 0, 0, 0);
