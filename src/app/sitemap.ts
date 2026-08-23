import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const paths = ["", "/gallery", "/book", "/login", "/register"];

  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date()
  }));
}
