import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getHeroCarouselSettings, updateHeroCarouselSettings } from "@/lib/db/hero-slides";

export async function GET(request: Request) {
	try {
		await requireAuth(request);
		return NextResponse.json(await getHeroCarouselSettings());
	} catch (err) {
		const message = err instanceof Error ? err.message : "Failed to fetch carousel settings";
		const status = message === "Unauthorized" || message === "Invalid session" ? 401 : 500;
		return NextResponse.json({ error: message }, { status });
	}
}

export async function PUT(request: Request) {
	try {
		await requireAuth(request);
		const body = (await request.json()) as { autoplayDelayMs?: number; autoplayEnabled?: boolean };
		const autoplayDelayMs = Number(body.autoplayDelayMs);
		if (!Number.isInteger(autoplayDelayMs) || autoplayDelayMs < 2000 || autoplayDelayMs > 60000) {
			return NextResponse.json({ error: "Autoplay delay must be between 2 and 60 seconds" }, { status: 400 });
		}
		if (body.autoplayEnabled !== undefined && typeof body.autoplayEnabled !== "boolean") {
			return NextResponse.json({ error: "Autoplay enabled must be true or false" }, { status: 400 });
		}
		// Older admin tabs can update timing without changing the saved playback mode.
		const autoplayEnabled = body.autoplayEnabled ?? (await getHeroCarouselSettings()).autoplayEnabled;
		await updateHeroCarouselSettings(autoplayDelayMs, autoplayEnabled);
		return NextResponse.json({ autoplayDelayMs, autoplayEnabled });
	} catch (err) {
		const message = err instanceof Error ? err.message : "Failed to update carousel settings";
		const status = message === "Unauthorized" || message === "Invalid session" ? 401 : 500;
		return NextResponse.json({ error: message }, { status });
	}
}
