import { CertificationsView } from "@/components/public/content-views";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("certifications");

export default async function CertificationsPage() {
  return <CertificationsView portfolio={await getPortfolio()} />;
}
