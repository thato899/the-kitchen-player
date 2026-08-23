import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const gallerySchema = z.object({
  title: z.string().min(2, "Title is required."),
  story: z.string().min(2, "Story is required."),
  priceTag: z.string().optional()
});

export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json({ message: "Not authorized." }, { status: 403 });
  }

  const formData = await request.formData();
  const redirectTo = new URL("/admin", request.url);

  const parsed = gallerySchema.safeParse({
    title: formData.get("title"),
    story: formData.get("story"),
    priceTag: formData.get("priceTag") || undefined
  });

  if (!parsed.success) {
    redirectTo.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid album details.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirectTo.searchParams.set("error", "Gallery storage is not configured.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const image = formData.get("image");

  if (!(image instanceof File) || image.size === 0) {
    redirectTo.searchParams.set("error", "A cover image is required.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const extension = image.name.split(".").pop() || "jpg";
  const path = `${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("gallery")
    .upload(path, await image.arrayBuffer(), { contentType: image.type || "image/jpeg" });

  if (uploadError) {
    redirectTo.searchParams.set("error", "Could not upload the cover image.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const {
    data: { publicUrl }
  } = supabaseAdmin.storage.from("gallery").getPublicUrl(path);

  const { error: insertError } = await supabaseAdmin.from("gallery_albums").insert({
    title: parsed.data.title,
    story: parsed.data.story,
    price_tag: parsed.data.priceTag || null,
    cover_image_url: publicUrl,
    is_published: true
  });

  if (insertError) {
    redirectTo.searchParams.set("error", "Could not save the album.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  return NextResponse.redirect(redirectTo, { status: 303 });
}
