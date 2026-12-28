import { EducationView } from "@/components/public/content-views";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("education");

export default async function EducationPage() {
  return <EducationView portfolio={await getPortfolio()} />;
}
