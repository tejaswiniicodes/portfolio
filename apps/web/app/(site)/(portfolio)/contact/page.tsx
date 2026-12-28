import { ContactView } from "@/components/public/contact-view";
import { getPortfolio, pageMetadata, recordsOf } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("contact");

export default async function ContactPage() {
  const portfolio = await getPortfolio();
  return <ContactView contact={recordsOf(portfolio, "contact")[0]?.data} resume={Boolean(recordsOf(portfolio, "resume").length)} unavailable={portfolio.unavailable} />;
}
