import type { Locale } from "@/lib/i18n";
import type { BookingPause, ShopAudience } from "@/lib/shops/types";
import { isShopOpenOnDate } from "@/lib/shops/working-days";

/** Days from today: 0 today, 1 tomorrow, 2 the day after, more = calendar day. */
export type BookingDayOffset = number;

const ui = {
  ar: {
    heroBadgeMen: "صالون حلاقة",
    heroBadgeWomen: "صالون نسائي",
    navAbout: "من نحن",
    navBook: "احجز",
    navFaq: "الأسئلة",
    navContact: "تواصل",
    navLinks: "روابطنا",
    navServices: "الخدمات",
    servicesBadge: "قائمتنا",
    servicesTitle: "خدماتنا وأسعارنا",
    servicesSubtitle: "تصفح خدماتنا وأسعارها.",
    bookNow: "احجز الآن",
    heroCta: "احجز موعدك",
    heroSecondary: "تعرّف علينا",
    aboutBadge: "قصتنا",
    bookBadge: "الحجز",
    bookTitle: "احجز موعدك",
    bookSubtitle: "تصفح الخدمات، ثم اختر اليوم والوقت المناسب للحجز.",
    pickCategory: "الأقسام",
    allCategories: "الكل",
    pickService: "الخدمات",
    pickServiceHint: "الخدمات والأسعار للعرض",
    pickServicesTapHint: "اضغط على الخدمة عشان تختارها (اختياري) — تقدر تختار أكتر من خدمة",
    selectedCount: (count: number) => `تم اختيار ${count}`,
    clearSelection: "مسح",
    pickDay: "اختر اليوم",
    dayToday: "اليوم",
    dayTomorrow: "بكرة",
    dayAfterTomorrow: "بعد بكرة",
    dayClosed: "مغلق",
    dayPaused: "الحجز متوقف",
    pauseTitle: "الحجز متوقف الأيام دي",
    pauseDays: (from: string, to: string) =>
      from === to ? `يوم ${from}` : `من ${from} لحد ${to}`,
    pauseHint: "تقدر تحجز في يوم تاني",
    pickOtherDay: "اختار يوم تاني من التقويم",
    pickOtherDayClosed: "المحل مقفول اليوم ده، اختار يوم تاني",
    pickOtherDayPaused: "الحجز متوقف اليوم ده، اختار يوم تاني",
    pickTime: "اختر الوقت",
    confirmBooking: "تأكيد الحجز",
    needServiceDayAndTime: "اختر يومًا ووقتًا للمتابعة",
    modalTitle: "تأكيد الحجز",
    modalSummaryDay: "اليوم",
    modalSummaryTime: "الوقت",
    modalSummaryServices: "الخدمات",
    modalNoServices: "بدون خدمات محددة",
    modalPhoneLabel: "رقم الهاتف",
    modalPhonePlaceholder: "مثال: 01020233296",
    modalNameLabel: "الاسم",
    modalNamePlaceholder: "اكتب اسمك",
    modalCheckPhone: "تحقق من الرقم",
    modalChecking: "جارٍ البحث...",
    modalWelcomeBack: (name: string) => `أهلاً بعودتك، ${name}!`,
    modalNewClient: "رقم جديد — اكتب اسمك لإتمام الحجز",
    modalInvalidPhone: "رقم الهاتف غير صحيح",
    modalLookupError: "تعذر البحث عن العميل. تأكد من إعدادات الحجز وحاول مرة أخرى.",
    modalNameRequired: "الاسم مطلوب",
    modalSubmit: "تأكيد الحجز",
    modalSubmitting: "جارٍ الحجز...",
    modalSuccess: "تم الحجز بنجاح! نراك قريبًا.",
    modalError: "تعذر إتمام الحجز، حاول مرة أخرى.",
    modalDuplicateReservation: "لديك حجز بالفعل في هذا اليوم.",
    modalSlotFullyBooked: "هذا الموعد محجوز بالكامل. اختر وقتًا آخر.",
    modalWorkerLabel: "اختار الفني",
    modalWorkersLoading: "بنحمّل الفنيين...",
    modalAnyWorker: "أي فني",
    modalWorkerRequired: "لازم تختار الفني",
    modalSummaryWorker: "الفني",
    modalWorkerUnavailable: "الفني ده مش متاح دلوقتي. اختار فني تاني.",
    modalServicesLabel: "اختار الخدمة",
    modalServicesOptional: "(اختياري)",
    modalNoteLabel: "ملاحظة",
    modalNotePlaceholder: "اكتب أي ملاحظة للمحل",
    modalServicesHint: "تقدر تختار أكتر من خدمة",
    modalServicesTotal: "الإجمالي",
    modalClose: "إغلاق",
    modalCancel: "إلغاء",
    slotFullyBooked: "محجوز",
    contactBadge: "الموقع",
    contactTitle: "تواصل معنا",
    contactSubtitle: "زورنا أو راسلنا — نرد عليك بسرعة.",
    hoursTitle: "أوقات العمل",
    addressTitle: "العنوان",
    openMap: "فتح الخريطة",
    directions: "احصل على الاتجاهات",
    mapTitle: "موقع المحل على الخريطة",
    callUs: "اتصل بنا",
    emailUs: "البريد",
    contactUs: "تواصل معنا",
    socialTitle: "تابعنا",
    socialFacebook: "فيسبوك",
    socialInstagram: "إنستغرام",
    socialTikTok: "تيك توك",
    socialWhatsApp: "واتساب",
    faqBadge: "الدعم",
    faqTitle: "الأسئلة الشائعة",
    faqSubtitle: "إجابات سريعة على أكثر الأسئلة اللي بتوصلنا.",
    poweredBy: "مدعوم من",
    bookingMessage: (
      shop: string,
      services: string,
      day: string,
      time: string,
    ) =>
      `مرحبًا، أرغب بالحجز في ${shop}\nالخدمات:\n${services}\nاليوم: ${day}\nالوقت: ${time}`,
  },
  en: {
    heroBadgeMen: "Barbershop",
    heroBadgeWomen: "Beauty salon",
    navAbout: "About",
    navBook: "Book",
    navFaq: "FAQ",
    navContact: "Contact",
    navLinks: "Our links",
    navServices: "Services",
    servicesBadge: "Our menu",
    servicesTitle: "Services & prices",
    servicesSubtitle: "Browse our services and prices.",
    bookNow: "Book now",
    heroCta: "Book your visit",
    heroSecondary: "About us",
    aboutBadge: "Our story",
    bookBadge: "Booking",
    bookTitle: "Reserve a slot",
    bookSubtitle: "Browse the services, then choose a day and time to reserve.",
    pickCategory: "Categories",
    allCategories: "All",
    pickService: "Services",
    pickServiceHint: "Services and prices for viewing",
    pickServicesTapHint: "Tap a service to pick it (optional) — you can pick more than one",
    selectedCount: (count: number) => `${count} selected`,
    clearSelection: "Clear",
    pickDay: "Choose a day",
    dayToday: "Today",
    dayTomorrow: "Tomorrow",
    dayAfterTomorrow: "Day after tomorrow",
    dayClosed: "Closed",
    dayPaused: "Booking stopped",
    pauseTitle: "Booking is stopped on these days",
    pauseDays: (from: string, to: string) =>
      from === to ? `On ${from}` : `From ${from} to ${to}`,
    pauseHint: "You can book another day",
    pickOtherDay: "Pick another day from the calendar",
    pickOtherDayClosed: "The shop is closed that day, pick another day",
    pickOtherDayPaused: "Booking is stopped that day, pick another day",
    pickTime: "Choose a time",
    confirmBooking: "Confirm booking",
    needServiceDayAndTime: "Select a day and a time to continue",
    modalTitle: "Confirm your booking",
    modalSummaryDay: "Day",
    modalSummaryTime: "Time",
    modalSummaryServices: "Services",
    modalNoServices: "No specific services",
    modalPhoneLabel: "Phone number",
    modalPhonePlaceholder: "e.g. 01020233296",
    modalNameLabel: "Name",
    modalNamePlaceholder: "Enter your name",
    modalCheckPhone: "Check number",
    modalChecking: "Searching...",
    modalWelcomeBack: (name: string) => `Welcome back, ${name}!`,
    modalNewClient: "New number — enter your name to finish booking",
    modalInvalidPhone: "Invalid phone number",
    modalLookupError:
      "Could not look up this client. Check booking setup and try again.",
    modalNameRequired: "Name is required",
    modalSubmit: "Confirm booking",
    modalSubmitting: "Booking...",
    modalSuccess: "Booked successfully! See you soon.",
    modalError: "Could not complete the booking, please try again.",
    modalDuplicateReservation:
      "You already have a reservation on this day.",
    modalSlotFullyBooked:
      "This time is fully booked. Please choose another slot.",
    modalWorkerLabel: "Pick a worker",
    modalWorkersLoading: "Loading workers...",
    modalAnyWorker: "Any worker",
    modalWorkerRequired: "Please pick a worker",
    modalSummaryWorker: "Worker",
    modalWorkerUnavailable: "This worker isn't available now. Please pick another one.",
    modalServicesLabel: "Pick services",
    modalServicesOptional: "(optional)",
    modalNoteLabel: "Note",
    modalNotePlaceholder: "Write any note for the shop",
    modalServicesHint: "You can pick more than one",
    modalServicesTotal: "Total",
    modalClose: "Close",
    modalCancel: "Cancel",
    slotFullyBooked: "Booked",
    contactBadge: "Location",
    contactTitle: "Contact us",
    contactSubtitle: "Visit us or message us — we’ll get back quickly.",
    hoursTitle: "Opening hours",
    addressTitle: "Address",
    openMap: "Open map",
    directions: "Get directions",
    mapTitle: "Shop location on the map",
    callUs: "Call us",
    emailUs: "Email",
    contactUs: "Contact us",
    socialTitle: "Follow us",
    socialFacebook: "Facebook",
    socialInstagram: "Instagram",
    socialTikTok: "TikTok",
    socialWhatsApp: "WhatsApp",
    faqBadge: "Support",
    faqTitle: "Frequently asked questions",
    faqSubtitle: "Quick answers to the questions we get most often.",
    poweredBy: "Powered by",
    bookingMessage: (
      shop: string,
      services: string,
      day: string,
      time: string,
    ) =>
      `Hi, I'd like to book at ${shop}\nServices:\n${services}\nDay: ${day}\nTime: ${time}`,
  },
} as const;

type BarberUiStaticKey = Exclude<
  keyof (typeof ui)["ar"],
  "bookingMessage" | "selectedCount" | "modalWelcomeBack" | "pauseDays"
>;

export type BarberUiCopy = {
  [K in BarberUiStaticKey]: string;
} & {
  selectedCount: (count: number) => string;
  pauseDays: (from: string, to: string) => string;
  modalWelcomeBack: (name: string) => string;
  bookingMessage: (
    shop: string,
    services: string,
    day: string,
    time: string,
  ) => string;
};

export function getBarberUi(locale: Locale): BarberUiCopy {
  return ui[locale];
}

export function getHeroBadge(
  locale: Locale,
  audience: ShopAudience,
): string {
  const copy = ui[locale];
  return audience === "women" ? copy.heroBadgeWomen : copy.heroBadgeMen;
}

function addDays(base: Date, days: number): Date {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return date;
}

function formatBookingDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    numberingSystem: "latn",
  }).format(date);
}

function toLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parses "YYYY-MM-DD" as a local date (midnight), or null. */
function fromLocalISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Days from today to a "YYYY-MM-DD" date (0 = today), or null. */
export function getBookingDayOffset(iso: string): BookingDayOffset | null {
  const date = fromLocalISODate(iso);
  if (!date) return null;
  return Math.round(
    (date.getTime() - startOfToday().getTime()) / (24 * 60 * 60 * 1000),
  );
}

/** Calendar booking (shop.bookingCalendar): today up to 2 months ahead. */
export function getBookingCalendarRange(): { minISO: string; maxISO: string } {
  const today = startOfToday();
  const max = new Date(today);
  max.setMonth(max.getMonth() + 2);
  return { minISO: toLocalISODate(today), maxISO: toLocalISODate(max) };
}

/** Is a "YYYY-MM-DD" date bookable from the calendar (in range and open)? */
export function isCalendarDateBookable(
  iso: string,
  workingDays?: string[] | null,
): boolean {
  const date = fromLocalISODate(iso);
  if (!date) return false;
  const { minISO, maxISO } = getBookingCalendarRange();
  if (iso < minISO || iso > maxISO) return false;
  return isShopOpenOnDate(date, workingDays);
}

/** Is a "YYYY-MM-DD" day inside the shop's stop-bookings days (shop.bookingPause)? */
export function isBookingPausedOn(
  iso: string,
  pause?: BookingPause | null,
): boolean {
  return Boolean(pause && iso >= pause.from && iso <= pause.to);
}

/** The stop-bookings days, or null once the last day passed on this device. */
export function getActiveBookingPause(
  pause?: BookingPause | null,
): BookingPause | null {
  if (!pause) return null;
  return pause.to >= toLocalISODate(startOfToday()) ? pause : null;
}

/** "YYYY-MM-DD" → "5 يناير" / "5 January" (Western digits). */
export function formatPauseDate(iso: string, locale: Locale): string {
  const date = fromLocalISODate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    numberingSystem: "latn",
  }).format(date);
}

/**
 * Today, tomorrow and the day after. With `pickedDateISO` (a day picked from
 * the booking calendar, later than those three) it is added as a 4th option.
 * Days inside `pause` (stop bookings) are not open and get `paused: true`.
 */
export function getBookingDayOptions(
  locale: Locale,
  workingDays?: string[] | null,
  pickedDateISO?: string | null,
  pause?: BookingPause | null,
) {
  const now = new Date();
  const copy = ui[locale];
  const labels = [copy.dayToday, copy.dayTomorrow, copy.dayAfterTomorrow];
  const intlLocale = locale === "ar" ? "ar-EG" : "en-GB";

  const options = labels.map((label: string, offset) => {
    const date = addDays(now, offset);
    const dateISO = toLocalISODate(date);
    const paused = isBookingPausedOn(dateISO, pause);
    return {
      offset: offset as BookingDayOffset,
      label,
      dateLabel: formatBookingDate(date, locale),
      dateISO,
      isOpen: !paused && isShopOpenOnDate(date, workingDays),
      paused,
    };
  });

  const picked = pickedDateISO ? fromLocalISODate(pickedDateISO) : null;
  const pickedOffset = pickedDateISO ? getBookingDayOffset(pickedDateISO) : null;
  if (picked && pickedOffset !== null && pickedOffset >= options.length) {
    options.push({
      offset: pickedOffset,
      label: new Intl.DateTimeFormat(intlLocale, { weekday: "long" }).format(
        picked,
      ),
      dateLabel: new Intl.DateTimeFormat(intlLocale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        numberingSystem: "latn",
      }).format(picked),
      dateISO: toLocalISODate(picked),
      isOpen:
        !isBookingPausedOn(toLocalISODate(picked), pause) &&
        isShopOpenOnDate(picked, workingDays),
      paused: isBookingPausedOn(toLocalISODate(picked), pause),
    });
  }

  return options;
}

export function getDefaultBookingDayOffset(
  dayOptions: Array<{ offset: BookingDayOffset; isOpen: boolean }>,
): BookingDayOffset | null {
  return dayOptions.find((day) => day.isOpen)?.offset ?? null;
}
