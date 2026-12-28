import type { MetadataRoute } from "next";
import { getPortfolio, pageUrl, recordsOf, routes } from "@/lib/portfolio";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getPortfolio();
  const availableEducation = new Set(recordsOf(data, "education").map(record => record.slug));
  return Object.entries(routes).filter(([key]) => !["btech", "hsc", "ssc"].includes(key) || availableEducation.has(key))
    .map(([, path]) => ({ url: pageUrl(path) }));
}
