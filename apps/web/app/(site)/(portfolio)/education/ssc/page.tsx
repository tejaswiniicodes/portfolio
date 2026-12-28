import { QualificationPage } from "@/components/public/qualification";
import { pageMetadata } from "@/lib/portfolio";

export const generateMetadata = () => pageMetadata("ssc");
export default function SscPage() { return <QualificationPage qualification="ssc" />; }
