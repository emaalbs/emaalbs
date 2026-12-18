"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, Ticket, ShieldCheck, Clock3, CalendarDays, MapPin } from "lucide-react";
import { EditionDateList } from "./EditionDateList";
import { Container } from "@/components/ui/Container";
import { useI18n } from "@/i18n/provider";
import { type BookingConfig, type BookingAvailability, formatBookingPrice, bookingTiers } from "@/lib/booking-config";
import { digest } from "@/lib/payments/core";

const messages: Record<string, [string, string]> = {
	retry_not_safe: ["We cannot confirm that it is safe to retry yet. Refresh the booking status or contact the organizer. Do not pay again while the result is uncertain.", "لم نتمكن من تأكيد إمكانية إعادة الدفع بأمان. حدّث حالة الحجز أو تواصل مع المنظم، ولا تكرر الدفع ما دامت النتيجة غير مؤكدة."],
	booking_changed: ["The booking details or price have changed. Return to the summit and review the current offer before booking.", "تغيرت تفاصيل الحجز أو السعر. عد إلى صفحة القمة وراجع العرض الحالي قبل الحجز."],
	payment_origin_required: ["Please open this edition on https://emaalbs.com to continue payment.", "يرجى فتح صفحة القمة على https://emaalbs.com لمتابعة الدفع."],
	unauthorized: ["This private real-payment test requires local admin sign-in. Sign in using the link below in the same browser, then return here. Your form remains filled in.", "تجربة الدفع الفعلي الخاصة تتطلب تسجيل الدخول إلى الأدمن المحلي. افتح رابط الدخول أدناه في المتصفح نفسه، ثم عد إلى هذه الصفحة؛ ستبقى بياناتك في النموذج."],
	payments_unavailable: ["Online payment is not available yet. Please contact the organizer.", "الدفع الإلكتروني غير متاح حاليًا. يرجى التواصل مع المنظم."],
	gateway_unavailable: ["Payment service did not respond. Please retry; your reservation will not be duplicated.", "لم تستجب خدمة الدفع. أعد المحاولة؛ لن يتكرر حجزك."],
	sold_out_or_changed: ["Seats are unavailable or the offer has changed. Refresh this page.", "نفدت المقاعد أو تغير العرض. يرجى تحديث الصفحة."],
	booking_closed: ["Bookings are currently closed.", "الحجز مغلق حاليًا."],
	too_many_requests: ["Too many attempts. Please try again in 10 minutes.", "محاولات كثيرة. يرجى المحاولة بعد 10 دقائق."],
	invalid_details: ["Please check your name, email and phone number.", "يرجى التأكد من الاسم والبريد ورقم الهاتف."],
	request_conflict: ["Your details changed. Please reload before starting a new booking.", "تغيرت بيانات الحجز. حدّث الصفحة قبل إنشاء حجز جديد."],
	real_payment_locked: ["The private payment pilot is not enabled on this local server.", "تجربة الدفع الفعلي غير مفعّلة على هذا الخادم المحلي."],
	real_payment_not_allowed: ["This private pilot is limited to the approved edition and at most IQD 1,000, with explicit consent.", "الاختبار المالي مخصص للنسخة المعتمدة وبحد أقصى 1,000 دينار، ويتطلب موافقتك الصريحة."],
	gateway_currency_unavailable: ["This integration currently supports IQD only.", "الربط الحالي يدعم الدينار العراقي فقط."],
	gateway_registration_pending: ["Your payment request is being checked. Do not start another booking; contact the organizer if this persists.", "طلب الدفع قيد التحقق. لا تبدأ حجزًا آخر؛ تواصل مع المنظم إذا استمرت الحالة."],
	gateway_registration_rejected: ["The gateway could not register this request. Please contact the organizer.", "تعذر تسجيل الطلب لدى بوابة الدفع. يرجى التواصل مع المنظم."],
};
export function bookingMessage(code: string, ar: boolean) {
	return messages[code]?.[ar ? 1 : 0] || (ar ? "تعذر إكمال الطلب. أعد المحاولة لاحقًا." : "Unable to complete the request. Please try again shortly.");
}
export function EditionBooking({ slug, config, date, location, simulation=false, standalone=false, eventTitle }: { eventTitle?: string; slug: string; config: BookingConfig; date: { en: string; ar: string }; location: { en: string; ar: string }; simulation?:boolean; standalone?:boolean }) {
	const { locale } = useI18n();
	const ar = locale === "ar";
	const tiers = bookingTiers(config).filter(t => t.enabled);
	const [tierId, setTierId] = useState(tiers[0]?.id || "");
	const selectedTier = tiers.find(t => t.id === tierId) || tiers[0];
	const [open, setOpen] = useState(standalone);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [needsLogin, setNeedsLogin] = useState(false);
	const [preview, setPreview] = useState("");
	const [bookingReference, setBookingReference] = useState("");
	const [availability, setAvailability] = useState<BookingAvailability | null>(null);
	const [availabilityError, setAvailabilityError] = useState(false);
	useEffect(() => {
		if (!config.enabled) return;
		let disposed = false, inFlight = false;
		const controller = new AbortController();
		async function refresh() {
			if (document.visibilityState === "hidden" || inFlight) return;
			inFlight = true;
			try {
				const response = await fetch(`/api/ibs/editions/${encodeURIComponent(slug)}/booking/availability`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
				if (!response.ok) throw new Error("availability_unavailable");
				const data = await response.json() as BookingAvailability;
				if (!disposed) { setAvailability(data); setAvailabilityError(false); }
			} catch { if (!disposed) setAvailabilityError(true); }
			finally { inFlight = false; }
		}
		setAvailability(null); setAvailabilityError(false);
		void refresh();
		const timer = window.setInterval(() => void refresh(), 30000);
		window.addEventListener("focus", refresh);
		document.addEventListener("visibilitychange", refresh);
		return () => { disposed = true; controller.abort(); window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
	}, [slug, config.enabled]);
	const isUnavailable = (id: string) => !!availability && (!availability.enabled || !availability.tiers.some(t => t.id === id) || availability.tiers.find(t => t.id === id)?.remaining === 0);
	const soldOut = selectedTier ? isUnavailable(selectedTier.id) : false;
	function seatLabel(id: string) {
		if (availabilityError) return ar ? "تعذر تحديث عدد المقاعد" : "Seat availability could not be refreshed";
		if (!availability) return ar ? "جارٍ التحقق من المقاعد…" : "Checking available seats…";
		const tier = availability.tiers.find(t => t.id === id);
		if (!availability.enabled || !tier) return ar ? "الحجز مغلق" : "Booking closed";
		if (tier.remaining === null) return ar ? "مقاعد غير محدودة" : "Unlimited seats";
		if (tier.remaining === 0) return ar ? "نفدت المقاعد" : "Sold out";
		return ar ? `المقاعد المتبقية: ${tier.remaining}` : `Seats remaining: ${tier.remaining}`;
	}
	useEffect(() => {
		if (process.env.NODE_ENV !== "development" || !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return;
		const mode = new URLSearchParams(window.location.search).get("paymentPreview");
		if (mode === "tabadul" || mode === "tabadul-real") setPreview(mode);
	}, []);
	if (!config.enabled || !selectedTier) return null;
	const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-[var(--color-line)] bg-white px-4 text-[var(--color-ink)] outline-none focus:border-[var(--color-teal)] focus:ring-2 focus:ring-[var(--color-teal)]/20";
	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy || soldOut) return;
		setBusy(true); setError(""); setNeedsLogin(false);
		try {
			const form = new FormData(event.currentTarget);
			// Check this private pilot's local admin session before creating any booking.
			// Opening login in another tab preserves this form and its idempotency token.
			if (preview === "tabadul-real") {
				const session = await fetch("/api/admin/me", { cache: "no-store", credentials: "same-origin" });
				if (session.status === 401) { setNeedsLogin(true); throw new Error("unauthorized"); }
				if (!session.ok) throw new Error("payments_unavailable");
			}
			const payload = JSON.stringify({ slug, tierId:selectedTier.id, name: form.get("name"), email: form.get("email"), phone: form.get("phone"), acceptedTerms: form.get("terms") === "on", locale, paymentPreview: preview, realPaymentConsent: form.get("realPaymentConsent") === "on" });
			const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload))), b => b.toString(16).padStart(2, "0")).join("");
			const attemptKey = `ibs-booking-pending:${slug}`;
			const previous = JSON.parse(sessionStorage.getItem(attemptKey) || "null") as { token: string; fingerprint: string; createdAt: number } | null;
			// Keep the same attempt after a reload/network loss, without storing guest details.
			const key = previous?.fingerprint === fingerprint && Date.now() - previous.createdAt < 20 * 60000 && /^[a-f0-9]{64}$/.test(previous.token)
				? previous.token : Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
			// Verify storage before reserving; this capability stays in this browser tab, never in URLs.
			sessionStorage.setItem(attemptKey, JSON.stringify({ token: key, fingerprint, createdAt: previous?.token === key ? previous.createdAt : Date.now() }));
			const response = await fetch("/api/bookings/checkout", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key, ...(preview ? { "X-IBS-Payment-Preview": preview } : {}) }, body: payload });
			let result = await response.json() as { error?: string; booking: { id: string; status?: string; provider?: string }; checkoutUrl: string | null };
			if (result.booking?.id) { sessionStorage.setItem(`ibs-booking:${result.booking.id}`, key); setBookingReference(result.booking.id); }
			if (response.status === 401) { setNeedsLogin(true); throw new Error("unauthorized"); }
			if (!response.ok) throw new Error(result.error);
			if (result.booking.status === "failed" && ["tabadul", "tabadul-preview"].includes(result.booking.provider || "")) {
				const previousId = result.booking.id;
				const retried = await fetch(`/api/bookings/${previousId}/retry-payment`, { method: "POST", credentials: "same-origin", headers: { Authorization: `Bearer ${key}` } });
				result = await retried.json();
				const retryKey = await digest(`ibs-retry:v1:${previousId}:${key}`);
				if (result.booking?.id) {
					sessionStorage.setItem(`ibs-booking:${result.booking.id}`, retryKey);
					sessionStorage.setItem(attemptKey, JSON.stringify({ token: retryKey, fingerprint, createdAt: Date.now() }));
					setBookingReference(result.booking.id);
				}
				if (!retried.ok) {
					// The server already verified failure and created no new attempt.
					// Let the visitor review and accept the updated offer on the next submit.
					if (result.error === "booking_changed") sessionStorage.removeItem(attemptKey);
					throw new Error(result.error);
				}
			}
			window.location.assign(result.checkoutUrl || `/${locale}/booking/${result.booking.id}`);
		} catch (e) { setError(bookingMessage(e instanceof Error ? e.message : "", ar)); }
		finally { setBusy(false); }
	}
	const paymentNotes = <div className="mt-6 space-y-3 border-t border-[var(--color-line)] pt-5 text-xs leading-5 text-[var(--color-slate)] [&_svg]:shrink-0">
		<p className="flex items-center gap-2"><ShieldCheck size={16} />{ar ? "لن نطلب بيانات بطاقتك على هذه الصفحة." : "Card details are entered only on the payment provider’s page."}</p>
		<p className="flex items-start gap-2"><Clock3 size={16} className="shrink-0" />{ar ? "يبقى المقعد محجوزًا مؤقتًا لمدة 20 دقيقة أثناء الدفع. العدد المتبقي يستثني الحجوزات المؤكدة والمؤقتة، ويُحدّث تلقائيًا." : "Seats are held for 20 minutes during checkout. Availability excludes confirmed bookings and active holds, and refreshes automatically."}</p>
	</div>;
	return <section id="booking" className={`bg-[var(--color-warm)] scroll-mt-24 ${standalone ? "pb-12 pt-4" : "py-20 lg:py-24"}`}>
		<Container>
			<div className="overflow-hidden rounded-3xl bg-[var(--color-navy)] text-white shadow-xl">
				<div className={eventTitle ? "grid lg:grid-cols-[0.9fr_1.1fr]" : "grid lg:grid-cols-[1.15fr_1fr]"}>
					<div className={eventTitle ? "relative flex min-w-0 flex-col items-start overflow-hidden px-6 pt-6 pb-2 lg:px-10 lg:pt-12 lg:pb-0" : standalone ? "relative p-6 lg:p-12" : "relative p-7 sm:p-12 lg:p-16"}>
						<span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-gold)]/30 px-4 py-2 text-xs font-bold text-[var(--color-gold)]"><Ticket size={16} />{eventTitle ? config.title[locale] : ar ? "مقعدك في القمة" : "YOUR PLACE AT THE SUMMIT"}</span>
						<h2 className={standalone ? "mt-4 max-w-xl text-2xl font-bold leading-snug lg:text-4xl" : "mt-8 max-w-xl text-4xl font-bold leading-tight sm:text-5xl"}>{eventTitle || config.title[locale]}</h2>
						{config.description[locale].trim() && <p className={`${standalone ? "hidden lg:block" : ""} mt-6 whitespace-pre-line text-base leading-8 text-white/80`}>{config.description[locale]}</p>}
						{eventTitle ? <>
       <div className="mt-4 grid w-full gap-2 border-t border-white/20 pt-4 text-sm leading-6 text-white/90 lg:mt-8 lg:gap-4 lg:pt-6 lg:text-base">
        <div className="flex items-start gap-3"><CalendarDays size={18} className="mt-1 shrink-0 text-[var(--color-gold)]"/><EditionDateList dates={date} locale={locale}/></div>
        {location[locale] && <div className="flex items-start gap-3"><MapPin size={18} className="mt-1 shrink-0 text-[var(--color-gold)]"/><span dir="auto">{location[locale]}</span></div>}
       </div>
       <div className="hidden w-full text-white/85 lg:block [&>div]:border-white/20 [&>div]:text-sm [&>div]:text-white/85 [&_svg]:shrink-0 [&_svg]:text-[var(--color-gold)]">{paymentNotes}</div>
       <div aria-hidden="true" className="-mx-10 mt-auto hidden w-[calc(100%+5rem)] bg-bottom bg-no-repeat lg:block" style={{aspectRatio:"3.25",backgroundImage:"url(/images/ibs-davos-2027.svg)",backgroundSize:"100% auto",maskImage:"linear-gradient(transparent,#000 24%)"}}/>
      </> : <div className={`${standalone ? "hidden lg:grid" : "grid"} mt-10 gap-4 border-t border-white/15 pt-7 text-sm text-white/85`}>
							{[date[locale], location[locale]].filter(Boolean).map((text, i) => <div key={i} className="flex items-start gap-3"><Check size={18} className="shrink-0 text-[var(--color-gold)]" /><span>{text}</span></div>)}
						</div>}
					</div>
					<div className={eventTitle ? "m-3 min-w-0 rounded-2xl bg-white p-4 text-[var(--color-ink)] sm:m-6 sm:p-7" : "m-4 rounded-2xl bg-white p-6 text-[var(--color-ink)] sm:m-6 sm:p-9 lg:m-8"}>
						{simulation && <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">{ar?"تجربة محلية فقط — لا يُخصم أي مبلغ ولا تُفتح بوابة الدفع الحقيقية. يمكنك محاكاة النجاح ومراجعة الوصل.":"LOCAL TEST ONLY — no money is charged and no real gateway is contacted. Simulate success to preview your receipt."}</p>}
						{preview && <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">{preview === "tabadul" ? (ar ? "محاكاة ربط تبادل — لا يتم الاتصال بالشركة أو خصم أموال. لا تدخل بيانات بطاقة." : "Tabadul integration simulation — no gateway connection or money charged. Do not enter card details.") : (ar ? "اختبار دفع فعلي — قد يُخصم مبلغ حقيقي من بطاقتك. يتطلب حساب أدمن محليًا وتفعيلًا منفصلًا من الخادم." : "Real-money pilot — an actual charge may occur. Requires local admin sign-in and separate server activation.")}</p>}
						{!eventTitle && <p className="text-sm font-semibold text-[var(--color-slate)]">{ar ? "سعر المقعد / الخدمة" : "PER SEAT / SERVICE"}</p>}
						{preview === "tabadul-real" && <a href="/admin/login" target="_blank" rel="noopener" className="my-4 block rounded-lg border border-[var(--color-line)] p-3 text-sm font-bold leading-7 text-[var(--color-teal)] hover:bg-[var(--color-warm)] focus-visible:outline-2 focus-visible:outline-[var(--color-teal)]">{ar ? "قبل التجربة: سجّل الدخول إلى الأدمن المحلي (تبويب جديد)، ثم عد إلى هنا" : "Before testing: sign in to local admin (new tab), then return here"}</a>}
						<fieldset className="mt-4 space-y-3" disabled={busy}><legend className="mb-3 font-bold">{eventTitle && tiers.length === 1 ? (ar ? "تفاصيل المقعد" : "Seat details") : (ar ? "اختر فئة الحجز" : "Choose your category")}</legend>{tiers.map(tier => <label key={tier.id} className={`flex min-h-20 items-center gap-3 rounded-xl border-2 p-4 ${isUnavailable(tier.id) ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${selectedTier.id === tier.id ? "border-[var(--color-teal)] bg-[var(--color-warm)]" : "border-[var(--color-line)] hover:border-[var(--color-slate)]"}`}><input type="radio" name="booking-tier" value={tier.id} disabled={isUnavailable(tier.id)} checked={selectedTier.id === tier.id} onChange={() => {setTierId(tier.id);setError("");}} className="h-5 w-5 shrink-0 accent-[var(--color-teal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-teal)]" /><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-2"><strong className="break-words">{tier.name[locale]}</strong><span className="font-bold text-[var(--color-navy)]">{formatBookingPrice(tier.amountMinor,config.currency,locale)}</span></span><span data-seats-for={tier.id} className="mt-2 block text-sm font-semibold leading-6 text-[var(--color-teal)]">{seatLabel(tier.id)}</span></span></label>)}</fieldset>
						{(!eventTitle || tiers.length > 1) && <><p data-selected-availability role="status" className="mt-4 text-sm font-semibold leading-6 text-[var(--color-teal)]">{seatLabel(selectedTier.id)}</p>
						<p className="mt-5 break-words text-3xl font-bold text-[var(--color-navy)]">{formatBookingPrice(selectedTier.amountMinor, config.currency, locale)}</p></>}
						<p className="mt-3 text-sm leading-6 text-[var(--color-slate)]">{ar ? "حجز واحد لكل عملية، دون إنشاء حساب. يتأكد الحجز بعد التحقق من نجاح الدفع." : "One reservation per checkout. No account required. Confirmed after payment is verified."}</p>
						{!open ? <button disabled={soldOut} onClick={() => setOpen(true)} className="mt-8 flex min-h-14 w-full items-center justify-between gap-4 rounded-xl bg-[var(--color-gold)] px-6 font-bold text-[var(--color-navy)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-teal)] motion-reduce:transform-none disabled:opacity-50 disabled:cursor-not-allowed">{soldOut ? (ar ? "غير متاح للحجز" : "Booking unavailable") : config.buttonLabel[locale]}<ArrowUpRight className={ar ? "-scale-x-100" : ""} /></button> :
						<form onSubmit={submit} className="mt-7 space-y-4" aria-label={ar ? "بيانات الحجز" : "Booking details"}>
							<label className="block text-sm font-semibold">{ar ? "الاسم الكامل" : "Full name"}<input autoFocus={!standalone} required minLength={2} maxLength={120} name="name" autoComplete="name" className={inputClass} disabled={busy} /></label>
							<label className="block text-sm font-semibold">{ar ? "البريد الإلكتروني" : "Email address"}<input required type="email" maxLength={254} name="email" autoComplete="email" dir="ltr" className={inputClass} disabled={busy} /></label>
							<label className="block text-sm font-semibold">{ar ? "رقم الهاتف" : "Phone number"}<input required type="tel" minLength={6} maxLength={40} name="phone" autoComplete="tel" dir="ltr" className={inputClass} disabled={busy} /></label>
							{config.terms[locale].trim() && <p className="max-h-40 overflow-auto whitespace-pre-line rounded-lg bg-[var(--color-warm)] p-4 text-xs leading-6">{config.terms[locale]}</p>}
							<label className="flex items-start gap-3 py-2 text-sm leading-6"><input type="checkbox" name="terms" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-teal)]" />{config.terms[locale].trim() ? (ar ? "أؤكد بياناتي وأوافق على تفاصيل الحجز وشروطه الموضحة أعلاه." : "I confirm my details and accept the booking details and terms shown above.") : (ar ? "أؤكد صحة بياناتي وأوافق على تفاصيل الحجز والمبلغ المعروض." : "I confirm my details and accept the booking details and displayed amount.")}</label>
							{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
							{needsLogin && <a href="/admin/login" target="_blank" rel="noopener" className="block min-h-11 rounded-lg border border-[var(--color-line)] p-3 text-sm font-bold text-[var(--color-teal)] hover:bg-[var(--color-warm)] focus-visible:outline-2 focus-visible:outline-[var(--color-teal)]">{ar ? "تسجيل دخول الأدمن المحلي — ثم عد لإكمال الطلب" : "Sign in to local admin — then return to continue"}</a>}
							{error && bookingReference && <a href={`/${locale}/booking/${bookingReference}`} className="block break-all py-3 text-sm font-bold text-[var(--color-teal)]">{ar ? "متابعة الحجز: " : "Track booking: "}{bookingReference}</a>}
							{preview === "tabadul-real" && <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7"><input name="realPaymentConsent" type="checkbox" required className="mt-1 h-5 w-5 shrink-0" />{ar ? "أفهم أن هذه عملية مالية حقيقية وأوافق على دفع المبلغ المعروض، وليس محاكاة." : "I understand this is a real payment and consent to paying the displayed amount, not a simulation."}</label>}
							<button disabled={busy || soldOut} className="min-h-14 w-full rounded-xl bg-[var(--color-gold)] px-5 font-bold text-[var(--color-navy)] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-[var(--color-teal)] disabled:opacity-50">{soldOut ? (ar ? "غير متاح للحجز" : "Booking unavailable") : busy ? (ar ? "جارٍ تجهيز الحجز…" : "Preparing checkout…") : (ar ? "المتابعة إلى الدفع" : "Continue to payment")}</button>
						</form>}
						{eventTitle ? <div className="lg:hidden">{paymentNotes}</div> : paymentNotes}
					</div>
				</div>
			</div>
		</Container>
	</section>;
}
