import { QualificationPage } from "@/components/public/qualification";
import { pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("hsc");
export default function HscPage() { return <QualificationPage qualification="hsc" />; }
