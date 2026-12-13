import { NextResponse } from "next/server";

// Proxies OpenStreetMap Nominatim search (browser can't set the required User-Agent).
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 3) return NextResponse.json({ results: [] });

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", `${q}, Kenya`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "6");
    url.searchParams.set("countrycodes", "ke");
    const res = await fetch(url, {
      headers: { "User-Agent": "JR-Dishes-Ordering/1.0 (contact: +254741970716)" },
      next: { revalidate: 60 },
    });
    if (!res.ok) throw new Error(`geocode ${res.status}`);
    const data = await res.json();
    const results = (Array.isArray(data) ? data : []).map((r: any) => ({
      label: r.display_name as string,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
    }));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { results: [], error: "Location search is temporarily unavailable. Try GPS instead." },
      { status: 200 }
    );
  }
}
