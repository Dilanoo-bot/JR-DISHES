import { NextResponse } from "next/server";
import { RESTAURANT, deliveryFeeKes } from "@/lib/business";

export const dynamic = "force-dynamic";

/** Road distance from JR DISHES to the customer using OSRM (real road routing, not straight line). */
async function roadDistanceMeters(lat: number, lng: number): Promise<number | null> {
  const { lat: rlat, lng: rlng } = RESTAURANT;
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${rlng},${rlat};${lng},${lat}?overview=false&alternatives=false`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || typeof route.distance !== "number") return null;
    return Math.round(route.distance);
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "Invalid location coordinates." }, { status: 400 });
  }

  const meters = await roadDistanceMeters(lat, lng);
  if (meters === null) {
    return NextResponse.json(
      { error: "Could not calculate the road distance right now. Please try again or pick your location on the map/search." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    distanceMeters: meters,
    distanceKm: Math.round((meters / 1000) * 10) / 10,
    deliveryFee: deliveryFeeKes(meters),
  });
}
