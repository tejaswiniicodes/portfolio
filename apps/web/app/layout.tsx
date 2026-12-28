import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { getPortfolio, publicOrigin, recordsOf } from "@/lib/portfolio";
import "./globals.css";

const vt323 = localFont({ src: "../../../node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2", variable: "--font-vt323", display: "swap" });
const urbanist = localFont({ src: "../../../node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2", variable: "--font-urbanist", weight: "100 900", display: "swap" });
export const metadata: Metadata = { metadataBase: new URL(publicOrigin), title: "Tejaswini Kadu — Portfolio" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = recordsOf(await getPortfolio(), "settings")[0]?.data;
  return (
    <html lang="en" className={vt323.variable + " " + urbanist.variable} data-scroll-behavior="smooth" data-site-motion={settings?.motion ?? "system"} data-accent={settings?.accent ?? "blue"} suppressHydrationWarning>
      <body>
        <Script id="portfolio-motion-preference" strategy="beforeInteractive">{"(function(){var root=document.documentElement,stored;try{stored=localStorage.getItem('tk-motion')}catch(e){}var reduced=stored==='reduce'||(stored!=='full'&&(root.dataset.siteMotion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches));root.dataset.motion=reduced?'reduce':'full'})()"}</Script>
        {children}
      </body>
    </html>
  );
}
