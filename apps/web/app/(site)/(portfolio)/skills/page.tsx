import { SkillsView } from "@/components/public/content-views";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("skills");

export default async function SkillsPage() {
  return <SkillsView portfolio={await getPortfolio()} />;
}
