import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/work/4pointo", "/work/checkinn"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
