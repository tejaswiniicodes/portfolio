import { compareDisplayOrder, type ContentKind, type PageKey, type PublishedPortfolio, type PublishedRecord } from "@portfolio/shared";
import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import { cache } from "react";
import { isPagesExport, publicMediaPath, publicPath } from "./public-paths";

const api = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000";
export const siteName = "Tejaswini Kadu";
const origin = process.env.PUBLIC_SITE_URL ? new URL(process.env.PUBLIC_SITE_URL).origin : "http://127.0.0.1:3000";
export const publicOrigin = origin + publicPath("");
export const pageUrl = (path: string) => publicOrigin + path + (isPagesExport && path !== "/" ? "/" : "");
export const routes: Record<PageKey, string> = {
  home: "/", about: "/about", skills: "/skills", projects: "/projects", experience: "/experience",
  education: "/education", btech: "/education/btech", hsc: "/education/hsc", ssc: "/education/ssc",
  certifications: "/education/certifications", contact: "/contact", play: "/play",
};
const titleByPage: Record<PageKey, string> = {
  home: siteName + " — Portfolio", about: "About", skills: "Skills", projects: "Projects",
  experience: "Experience & Achievements", education: "Education", btech: "B.Tech in Computer Science",
  hsc: "Higher Secondary Certificate", ssc: "Secondary School Certificate",
  certifications: "Certifications & Learning", contact: "Contact", play: "Code & Cruise",
};

export const getPortfolio = cache(async (): Promise<PublishedPortfolio & { unavailable: boolean }> => {
  if (isPagesExport) {
    const snapshot = JSON.parse(await readFile("portfolio.json", "utf8")) as PublishedPortfolio;
    return { ...snapshot, unavailable: false };
  }
  try {
    const response = await fetch(api + "/api/v1/public/portfolio", { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error("Portfolio data unavailable");
    const data = await response.json() as PublishedPortfolio;
    return { ...data, unavailable: false };
  } catch {
    return { records: [], assets: {}, unavailable: true };
  }
});

export function recordsOf<K extends ContentKind>(portfolio: PublishedPortfolio, kind: K) {
  return portfolio.records.filter((record): record is Extract<PublishedRecord, { kind: K }> => record.kind === kind)
    .sort((a, b) => compareDisplayOrder(
      { slug: a.slug, order: "order" in a.data ? a.data.order : 0 },
      { slug: b.slug, order: "order" in b.data ? b.data.order : 0 },
    ));
}

export async function pageMetadata(key: PageKey): Promise<Metadata> {
  const data = await getPortfolio();
  const settings = recordsOf(data, "settings")[0]?.data;
  const siteTitle = recordsOf(data, "profile")[0]?.data.title ?? siteName;
  const page = settings?.pages[key];
  const title = key === "home"
    ? page?.title || settings?.metaTitle || titleByPage.home
    : (page?.title || titleByPage[key]) + " — " + siteTitle;
  const description = page?.description || settings?.metaDescription || undefined;
  const url = pageUrl(routes[key]);
  const image = origin + (settings?.socialAssetId ? publicMediaPath(settings.socialAssetId) : publicPath("/art/wheel.png"));
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: siteTitle, type: "website", images: [image] },
    twitter: { card: "summary", title, description, images: [image] },
  };
}
