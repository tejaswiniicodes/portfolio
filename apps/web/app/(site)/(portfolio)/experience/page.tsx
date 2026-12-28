import { ExperienceView } from "@/components/public/content-views";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("experience");

export default async function ExperiencePage() {
  return <ExperienceView portfolio={await getPortfolio()} />;
}
