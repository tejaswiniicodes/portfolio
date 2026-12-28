import type { MetadataRoute } from "next";
import { publicOrigin } from "@/lib/portfolio";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/v1/admin", "/api/v1/auth"] }, sitemap: publicOrigin + "/sitemap.xml" };
}
