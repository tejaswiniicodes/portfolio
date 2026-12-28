import { Projects } from "@/components/public/projects";
import { getPortfolio, pageMetadata, recordsOf } from "@/lib/portfolio";
import { ContentNotice } from "@/components/public/content-views";
import { PageHeading } from "@/components/public/ui";

export const generateMetadata = () => pageMetadata("projects");

export default async function ProjectsPage() {
  const data = await getPortfolio();
  if (data.unavailable) return <><PageHeading title="Projects" /><div className="site-wrap public-section"><ContentNotice unavailable entity="project" /></div></>;
  return <Projects projects={recordsOf(data, "project")} assets={data.assets} />;
}
