import { PublicSite } from "@/components/public/public-site";
import { getPortfolio, recordsOf, siteName } from "@/lib/portfolio";

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const name = recordsOf(await getPortfolio(), "profile")[0]?.data.title ?? siteName;
  return <PublicSite name={name}>{children}</PublicSite>;
}
