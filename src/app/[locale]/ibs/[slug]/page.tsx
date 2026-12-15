export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DavosVisit } from "@/components/ibs/DavosVisit";
import { EditionHero } from "@/components/ibs/EditionHero";
import { EditionStats } from "@/components/ibs/EditionStats";
import { EditionThemes } from "@/components/ibs/EditionThemes";
import { EditionSpeakers } from "@/components/ibs/EditionSpeakers";
import { EditionInitiatives } from "@/components/ibs/EditionInitiatives";
import { EditionSectorShares } from "@/components/ibs/EditionSectorShares";
import { EditionAgenda } from "@/components/ibs/EditionAgenda";
import { EditionSponsors } from "@/components/ibs/EditionSponsors";
import { EditionGallery } from "@/components/ibs/EditionGallery";
import { EditionVideos } from "@/components/ibs/EditionVideos";
import { EditionCtaBand } from "@/components/ibs/EditionCtaBand";
import { EditionQuickNav } from "@/components/ibs/EditionQuickNav";
import { EditionBooking } from "@/components/ibs/EditionBooking";
import { getBookingConfig } from "@/lib/bookings";
import { paymentCheckoutsDisabled, localBookingSimulationEnabled } from "@/lib/payments/availability";
import { getEditionBySlug, getEditions } from "@/data/ibs";
import { buildMetadata } from "@/lib/seo/metadata";
import { eventJsonLd } from "@/lib/seo/structured-data";
import { readEditionDates } from "@/lib/edition-dates";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
	const { slug, locale } = await params;
	const edition = await getEditionBySlug(slug);
	if (!edition) return {};
	const isAr = locale === "ar";
	return buildMetadata({
		type: "ibsEdition",
		locale: isAr ? "ar" : "en",
		slug,
		title: edition.title[isAr ? "ar" : "en"],
		description: edition.summary[isAr ? "ar" : "en"],
		image: edition.heroImage,
	});
}

export default async function IbsEditionPage({
	params,
}: {
	params: Promise<{ locale: string; slug: string }>;
}) {
	const { slug, locale } = await params;
	const [edition, allEditions] = await Promise.all([
		getEditionBySlug(slug),
		getEditions(),
	]);
	if (!edition) notFound();

	const currentLocale = locale === "ar" ? "ar" : "en";
	const booking = await getBookingConfig(slug);
	const simulation = await localBookingSimulationEnabled();
	if (await paymentCheckoutsDisabled() && !simulation) booking.enabled = false;

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(
						eventJsonLd({
							title: edition.title[currentLocale],
							description: edition.summary[currentLocale],
							image: edition.heroImage,
							startDate: readEditionDates(edition.dates).primary.en,
							location: edition.location?.[currentLocale],
							slug,
							locale: currentLocale,
						})
					),
				}}
			/>
			<Header />
			<main>
				<EditionHero edition={edition} />
				<EditionStats edition={edition} />
				<EditionBooking slug={slug} config={booking} date={edition.dates} location={edition.location} simulation={simulation} />
				<section id="themes">
					<EditionThemes edition={edition} />
				</section>
				<section id="agenda">
					<EditionAgenda edition={edition} />
				</section>
				<section id="speakers">
					<EditionSpeakers edition={edition} />
				</section>
				<section id="initiatives">
					<EditionInitiatives edition={edition} />
				</section>
				<EditionSectorShares edition={edition} />
				<section id="sponsors">
					<EditionSponsors edition={edition} />
				</section>
				<section id="videos">
					<EditionVideos edition={edition} />
				</section>
				<section id="gallery">
					<EditionGallery edition={edition} />
				</section>
				{slug === "ibs-davos-2027" && <DavosVisit locale={currentLocale} />}
				<EditionCtaBand edition={edition} allEditions={allEditions} />
			</main>
			<EditionQuickNav locale={currentLocale} />
			<Footer />
		</>
	);
}
