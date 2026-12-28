import { QualificationPage } from "@/components/public/qualification";
import { pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("btech");
export default function BTechPage() { return <QualificationPage qualification="btech" />; }
