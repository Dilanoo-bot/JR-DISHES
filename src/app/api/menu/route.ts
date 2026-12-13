import { NextResponse } from "next/server";
import { FALLBACK_MENU } from "@/lib/menu-data";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/** Public menu. Reads the owner-managed products table; falls back to the seed menu. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const { data, error } = await sb
        .from("products")
        .select("id, name, description, price_kes, image_url, is_available, category_id, categories ( slug, name, sort_order )");
      if (!error && data && data.length > 0) {
        const items = data.map((p: any) => ({
          id: p.id,
          categorySlug: p.categories?.slug || "other",
          categoryName: p.categories?.name || "Other",
          name: p.name,
          description: p.description,
          price: Number(p.price_kes),
          imageUrl: p.image_url,
          isAvailable: p.is_available,
        }));
        return NextResponse.json({ items, source: "db" });
      }
    } catch (e) {
      console.error("menu db error", e);
    }
  }
  return NextResponse.json({ items: FALLBACK_MENU, source: "fallback" });
}
