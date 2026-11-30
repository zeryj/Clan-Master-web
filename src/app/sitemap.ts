import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return [];

  const base = siteUrl.replace(/\/$/, "");
  const routes = ["/", "/clans", "/cwl", "/war", "/raid", "/leagues/legends/1", "/leagues/legends/2", "/leagues/legends/3"];

  return routes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
