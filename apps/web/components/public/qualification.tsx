import { notFound } from "next/navigation";
import { ContentNotice, EducationDetail } from "./content-views";
import { PageHeading } from "./ui";
import { getPortfolio, recordsOf } from "@/lib/portfolio";

export async function QualificationPage({ qualification }: { qualification: "btech" | "hsc" | "ssc" }) {
  const portfolio = await getPortfolio();
  if (portfolio.unavailable) return <><PageHeading title="Education" /><div className="site-wrap public-section"><ContentNotice unavailable entity="qualification" /></div></>;
  const record = recordsOf(portfolio, "education").find(({ slug }) => slug === qualification);
  if (!record) notFound();
  return <EducationDetail record={record} portfolio={portfolio} />;
}
