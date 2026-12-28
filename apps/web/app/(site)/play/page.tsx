import { CodeCruise } from "@/components/game/CodeCruise";
import { pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("play");

export default function PlayPage() {
  return <main id="main-content" tabIndex={-1}><CodeCruise /></main>;
}
