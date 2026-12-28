import { AboutView } from "@/components/public/content-views";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("about");

export default async function AboutPage() {
  return <AboutView portfolio={await getPortfolio()} />;
}
