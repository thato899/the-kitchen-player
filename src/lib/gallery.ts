import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type GalleryItem = {
  id?: string;
  title: string;
  story: string;
  priceTag: string | null;
  imageUrl: string;
};

/** Seed content shown when Supabase isn't configured, so the site still
 * demos well before a real gallery has been curated. */
export const demoGalleryItems: GalleryItem[] = [
  {
    title: "Harvest Table Reception",
    story: "Warm family-style service with plated mains and a late dessert table.",
    priceTag: "From R8,500",
    imageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80"
  },
  {
    title: "Corporate Launch Dinner",
    story: "Canapes, equipment setup, and a staffed buffet for a product launch.",
    priceTag: "Custom quote",
    imageUrl:
      "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=80"
  },
  {
    title: "Outdoor Celebration",
    story: "Mobile cooking stations, serving gear, and event breakdown support.",
    priceTag: "From R12,000",
    imageUrl:
      "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80"
  }
];

/**
 * Published gallery albums for the public site. Returns the curated demo
 * seed when Supabase isn't configured; otherwise queries real data (which
 * may legitimately be an empty list until an admin publishes an album).
 */
export async function getGalleryItems(): Promise<GalleryItem[]> {
  if (!isSupabaseConfigured()) {
    return demoGalleryItems;
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return demoGalleryItems;
  }

  const { data, error } = await supabase
    .from("gallery_albums")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return demoGalleryItems;
  }

  return data.map((album) => ({
    id: album.id,
    title: album.title,
    story: album.story,
    priceTag: album.price_tag,
    imageUrl: album.cover_image_url
  }));
}
