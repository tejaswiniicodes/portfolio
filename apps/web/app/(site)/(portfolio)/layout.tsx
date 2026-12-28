import { Footer } from "@/components/public/ui";
import { getPortfolio, recordsOf, siteName } from "@/lib/portfolio";

export default async function PortfolioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const data = await getPortfolio();
  const profile = recordsOf(data, "profile")[0]?.data;
  const contact = recordsOf(data, "contact")[0]?.data;
  return <><main id="main-content" tabIndex={-1}>{children}</main><Footer name={profile?.title ?? siteName} profile={profile} contact={contact} /></>;
}
