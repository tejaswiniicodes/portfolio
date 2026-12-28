import Image from "next/image";
import { Stripes } from "@/components/public/motion";
import { PressLink } from "@/components/public/press-feedback";
import { PublicSite } from "@/components/public/public-site";
import { getPortfolio, recordsOf, siteName } from "@/lib/portfolio";
import { publicPath } from "@/lib/public-paths";

export default async function NotFound() {
  const name = recordsOf(await getPortfolio(), "profile")[0]?.data.title ?? siteName;
  return <PublicSite name={name}>
    <main id="main-content" tabIndex={-1} className="not-found">
      <section className="not-found-inner">
        <div className="not-found-identity"><span>{name} / 404</span><Stripes /></div>
        <div className="not-found-art" aria-hidden="true">
          <div className="error-numerals"><span>4</span><Image src={publicPath("/art/wheel-404.png")} width={256} height={256} priority unoptimized alt="" /><span>4</span></div>
          <div className="error-road"><Image src={publicPath("/art/silver-coupe.png")} width={1207} height={401} alt="" priority unoptimized /></div>
        </div>
        <h1>Page not found.</h1>
        <p>The page you’re looking for may have moved or no longer exists.</p>
        <div className="action-row error-actions"><PressLink href="/" className="button button-primary">Back to Home</PressLink><PressLink href="/projects" className="button">Explore Projects</PressLink></div>
      </section>
    </main>
  </PublicSite>;
}
