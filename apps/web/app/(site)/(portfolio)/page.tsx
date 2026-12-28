import { Home } from "@/components/public/home";
import { getPortfolio, pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("home");

export default async function HomePage() {
  return <Home portfolio={await getPortfolio()} />;
}
