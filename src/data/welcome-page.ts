export type WelcomeText = { en: string; ar: string };
export type WelcomeDownload = {
 inDavosGuide?: boolean;
 id: string;
 visible: boolean;
 title: WelcomeText;
 description: WelcomeText;
 url: WelcomeText;
};
export const MAX_WELCOME_DOWNLOADS = 100;
export const venueFields = ["schedule", "address", "attendance", "walk", "rail", "localTransit", "mapNote", "railNote"] as const;
export type VenueGuide = Record<typeof venueFields[number], WelcomeText> & {
 enabled: boolean;
 mapUrl: string;
 railMapUrl: string;
 directionsUrl: string;
 timetableUrl: string;
};
export const emptyVenueGuide: VenueGuide = {
 enabled:false, mapUrl:"", railMapUrl:"", directionsUrl:"", timetableUrl:"",
 schedule: {en:"",ar:""},
 address: {en:"",ar:""},
 attendance: {en:"",ar:""},
 walk: {en:"",ar:""},
 rail: {en:"",ar:""},
 localTransit: {en:"",ar:""},
 mapNote: {en:"",ar:""},
 railNote: {en:"",ar:""}
};
export type WelcomePageSettings = {
 venue: VenueGuide;
 downloads: WelcomeDownload[];
 enabled: boolean;
 kicker: WelcomeText;
 title: WelcomeText;
 description: WelcomeText;
 dateLine: WelcomeText;
 locationLine: WelcomeText;
 imageUrl: string;
 agendaUrl: WelcomeText;
 agendaLabel: WelcomeText;
 agendaDescription: WelcomeText;
 agenda2Url: WelcomeText;
 agenda2Label: WelcomeText;
 agenda2Description: WelcomeText;
 registrationUrl: WelcomeText;
 registrationLabel: WelcomeText;
 detailsUrl: WelcomeText;
 enterLabel: WelcomeText;
};
const summit = "/ibs/iraq-business-summit-iii-ibs-iii-2026-the-exceptional-edition-baghdad-davos";
export const DEFAULT_WELCOME_PAGE: WelcomePageSettings = {
 venue: emptyVenueGuide,
 downloads: [],
 enabled: false,
 kicker: { en: "IRAQ BUSINESS SUMMIT III · THE EXCEPTIONAL EDITION", ar: "قمة الأعمال العراقية الثالثة · النسخة الاستثنائية" },
 title: { en: "From Baghdad.\nTo Davos.", ar: "من بغداد\nإلى دافوس" },
 description: { en: "A meeting of decision-makers, business leaders and investors. Explore Iraq’s investment opportunities and build international partnerships, from Baghdad to Davos.", ar: "لقاء يجمع صُنّاع القرار وقادة الأعمال والمستثمرين لاستكشاف الفرص الاستثمارية في العراق وبناء شراكات دولية، من بغداد إلى دافوس." },
 dateLine: { en: "Baghdad · 5–6 December 2026\nDavos · January 2027", ar: "بغداد · 5–6 ديسمبر 2026\nدافوس · يناير 2027" },
 locationLine: { en: "From digital transformation and governance to an investment-driven economy", ar: "من التحول الرقمي والحوكمة إلى اقتصاد يقوده الاستثمار" },
 imageUrl: "/api/media/ibs/hero/1793266665053-rnu932u8fp.webp",
 agendaUrl: { en: "", ar: "" },
 agendaLabel: { en: "Download agenda", ar: "تحميل الأجندة" },
 agendaDescription: { en: "", ar: "" },
 agenda2Url: { en: "", ar: "" },
 agenda2Label: { en: "Day two agenda", ar: "أجندة اليوم الثاني" },
 agenda2Description: { en: "", ar: "" },
 registrationUrl: { en: "", ar: "" },
 registrationLabel: { en: "Register your interest", ar: "سجّل اهتمامك" },
 detailsUrl: { en: "/en" + summit, ar: "/ar" + summit },
 enterLabel: { en: "Enter EMAAL website", ar: "الدخول إلى موقع أعمال" },
};
export const welcomeTextFields = ["kicker", "title", "description", "dateLine", "locationLine", "agendaLabel", "agendaDescription", "agenda2Label", "agenda2Description", "registrationLabel", "enterLabel"] as const;
export const welcomeUrlFields = ["agendaUrl", "agenda2Url", "registrationUrl", "detailsUrl"] as const;
export function safeWelcomeUrl(value: string): boolean {
 if (!value) return true;
 if (/[\\\u0000-\u0020\u007f]/.test(value)) return false;
 if (value.startsWith("/") && !value.startsWith("//")) return true;
 try { const u = new URL(value); return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password; } catch { return false; }
}
export function parseWelcomePage(value: unknown): WelcomePageSettings {
 if (!value || typeof value !== "object") throw new Error("Invalid settings / إعدادات غير صالحة");
 const input = value as Record<string, unknown>;
 if (typeof input.enabled !== "boolean") throw new Error("Invalid visibility setting");
 const result = { enabled: input.enabled } as WelcomePageSettings;
 const guide = (input.venue === undefined ? emptyVenueGuide : input.venue) as VenueGuide;
 if (!guide || typeof guide.enabled !== "boolean") throw new Error("Invalid venue guide");
 result.venue = {...emptyVenueGuide, enabled: guide.enabled};
 for (const field of venueFields) {
  const pair = guide[field];
  if (!pair || typeof pair.en !== "string" || typeof pair.ar !== "string" || pair.en.length > 2000 || pair.ar.length > 2000)
   throw new Error("Invalid venue text / تحقق من نص دليل الوصول " + field);
  result.venue[field] = {en:pair.en.trim(), ar:pair.ar.trim()};
 }
 for (const field of ["mapUrl","railMapUrl","directionsUrl","timetableUrl"] as const) {
  const url = guide[field];
  if (typeof url !== "string" || url.length > 2000 || !safeWelcomeUrl(url.trim())) throw new Error("Invalid link / رابط غير صالح " + field);
  result.venue[field] = url.trim();
 }
 if (guide.enabled && !result.venue.mapUrl) throw new Error("Add a venue map / أضف خريطة الموقع");

 for (const field of [...welcomeTextFields, ...welcomeUrlFields]) {
  // Older saved configurations have only one agenda; read them without a migration.
  const optional = ["agendaDescription", "agenda2Url", "agenda2Label", "agenda2Description"].includes(field);
  const pair = (input[field] === undefined && optional ? DEFAULT_WELCOME_PAGE[field] : input[field]) as Record<string, unknown> | undefined;
  if (!pair || typeof pair.en !== "string" || typeof pair.ar !== "string") throw new Error("Both language fields are required: " + field);
  const max = field === "description" ? 2000 : 1000;
  if (pair.en.length > max || pair.ar.length > max) throw new Error("Text is too long: " + field);
  result[field] = { en: pair.en.trim(), ar: pair.ar.trim() };
 }
 for (const field of welcomeUrlFields) for (const locale of ["en", "ar"] as const) if (!safeWelcomeUrl(result[field][locale])) throw new Error("Use a valid https:// or /path link: " + field);
 if (typeof input.imageUrl !== "string" || input.imageUrl.length > 2000 || !safeWelcomeUrl(input.imageUrl.trim())) throw new Error("Invalid image URL");
 result.imageUrl = input.imageUrl.trim();
 if (result.agenda2Url.en || result.agenda2Url.ar) for (const locale of ["en", "ar"] as const) if (!result.agenda2Label[locale]) throw new Error("Required in both languages: agenda2Label");
 for (const field of ["title", "enterLabel", "agendaLabel", "registrationLabel"] as const) for (const locale of ["en", "ar"] as const) if (!result[field][locale]) throw new Error("Required in both languages: " + field);
 // Read legacy uploads without writing to the database. An explicit empty list
 // stays empty, so deleting every file never restores the legacy agenda links.
 const downloads = input.downloads === undefined
  ? [
     {id:"agenda-1",visible:true,title:result.agendaLabel,description:result.agendaDescription,url:result.agendaUrl},
     {id:"agenda-2",visible:true,title:result.agenda2Label,description:result.agenda2Description,url:result.agenda2Url},
    ].filter(file=>file.url.en||file.url.ar)
  : input.downloads;
 if (!Array.isArray(downloads) || downloads.length > MAX_WELCOME_DOWNLOADS) throw new Error("Maximum 100 files / الحد الأقصى 100 ملف");
 const ids = new Set<string>();
 result.downloads = downloads.map((raw,index)=>{
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid file / ملف غير صالح");
  const file = raw as Record<string,unknown>;
  if (typeof file.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(file.id) || ids.has(file.id)) throw new Error("Invalid or duplicate file ID");
  ids.add(file.id);
  if (typeof file.visible !== "boolean") throw new Error("Invalid file visibility");
  const parsed = {id:file.id,visible:file.visible} as WelcomeDownload;
  if (file.inDavosGuide !== undefined && typeof file.inDavosGuide !== "boolean") throw new Error("Invalid guide setting / تحقق من إعداد الدليل");
  if (file.inDavosGuide) parsed.inDavosGuide = true;
  for (const key of ["title","description","url"] as const) {
   const pair = file[key] as Record<string,unknown> | undefined;
   if (!pair || typeof pair.en !== "string" || typeof pair.ar !== "string") throw new Error("Both languages are required for file " + (index+1));
   const max = key === "title" ? 200 : 2000;
   if (pair.en.length > max || pair.ar.length > max) throw new Error("File text is too long / نص الملف طويل جدًا");
   parsed[key] = {en:pair.en.trim(),ar:pair.ar.trim()};
  }
  for (const locale of ["en","ar"] as const) if (!safeWelcomeUrl(parsed.url[locale])) throw new Error("Invalid file link / رابط الملف غير صالح");
  if (parsed.visible && (!parsed.title.en || !parsed.title.ar || !(parsed.url.en || parsed.url.ar))) throw new Error(`File ${index+1}: add both titles and a file link, or hide it / أضف العنوان باللغتين ورابط الملف أو أخفِه`);
  return parsed;
 });
 return result;
}
export function welcomeUrl(pair: WelcomeText, locale: "en" | "ar") { return pair[locale] || pair[locale === "en" ? "ar" : "en"]; }
