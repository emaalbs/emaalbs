import type { Localized } from "@/data/ibs/types";
import { dateLabel, labelDay, readEditionDates } from "@/lib/edition-dates";

export function EditionDateList({ dates, locale }: { dates: Localized; locale: keyof Localized }) {
	const { primary, extra } = readEditionDates(dates);
	const first = labelDay(primary.en);
 const extraLabel = (day: string) => {
  const label = dateLabel(day)[locale];
  return locale === "ar" && /[0-9]/.test(primary.ar)
   ? label.replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
   : label;
 };
	return <span className="min-w-0">
		{first ? <time dateTime={first}><bdi>{primary[locale]}</bdi></time> : <bdi>{primary[locale]}</bdi>}
		{extra.map((day, i) => <span key={i}> · <time className="inline-block" dateTime={day}><bdi>{extraLabel(day)}</bdi></time></span>)}
	</span>;
}
