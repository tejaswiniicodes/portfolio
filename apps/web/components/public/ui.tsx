import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight, FileText, Github, Linkedin, Mail, Phone } from "lucide-react";
import type { ContentData, Section } from "@portfolio/shared";
import { publicMediaPath, publicPath, resumePath } from "@/lib/public-paths";
import { Stripes } from "./motion";
import { FooterTailLight } from "./footer-tail-light";
import { PressAnchor, PressLink } from "./press-feedback";

export function ExternalLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const Anchor = className?.split(/\s+/).includes("button") ? PressAnchor : "a";
  return <Anchor href={href} className={className} target="_blank" rel="noopener noreferrer">{children}</Anchor>;
}

export function ResumeLink({ className = "button button-quiet" }: { className?: string }) {
  return <ExternalLink href={resumePath} className={className}>View Résumé <ArrowUpRight size={16} aria-hidden="true" /></ExternalLink>;
}

export function phoneDisplay(phone: string) {
  return /^\+91\d{10}$/.test(phone) ? "+91 " + phone.slice(3) : phone;
}

export function SocialLinks({ contact }: { contact: ContentData["contact"] }) {
  return <div className="social-links">
    {contact.github && <ExternalLink href={contact.github}><Github size={17} aria-hidden="true" /> GitHub</ExternalLink>}
    {contact.linkedin && <ExternalLink href={contact.linkedin}><Linkedin size={17} aria-hidden="true" /> LinkedIn</ExternalLink>}
  </div>;
}

export function Footer({ name, profile, contact }: { name: string; profile?: ContentData["profile"]; contact?: ContentData["contact"] }) {
  const subtitle = contact?.footerSubtitle || profile?.eyebrow;
  const note = contact?.footerNote || profile?.hero;
  return <footer className="public-footer">
    <FooterTailLight />
    <div className="site-wrap">
      <Stripes />
      <div className="footer-grid">
        <div><Link href="/" className="footer-name">{name}</Link>{subtitle && <p>{subtitle}</p>}{note && <p>{note}</p>}</div>
        <nav aria-label="Footer navigation"><h2>Explore</h2><Link href="/about">About</Link><Link href="/skills">Skills</Link><Link href="/projects">Projects</Link><Link href="/experience">Experience</Link><Link href="/education">Education</Link><Link href="/contact">Contact</Link></nav>
        {contact && (
          <div className="footer-connect">
            <h2>Connect</h2>
            <div className="footer-contact-links flex flex-col items-start gap-2">
              <a href={"mailto:" + contact.email}><Mail size={16} aria-hidden="true" />{contact.email}</a>
              {contact.phone && <a href={"tel:" + contact.phone}><Phone size={16} aria-hidden="true" />{phoneDisplay(contact.phone)}</a>}
              <SocialLinks contact={contact} />
            </div>
          </div>
        )}
      </div>
      <div className="footer-bottom"><span>© {name}</span><span>{contact?.location ?? profile?.location}</span></div>
    </div>
  </footer>;
}

export function PageHeading({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: React.ReactNode }) {
  return <header className="page-hero"><div className="site-wrap page-hero-inner">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1>{title}</h1><Stripes />
    {description && <p className="page-intro">{description}</p>}
    {children}
  </div></header>;
}

export function Chips({ values }: { values: readonly string[] }) {
  if (!values.length) return null;
  return <ul className="chip-row" aria-label="Technologies">{values.map((value, index) => <li className="chip" key={value + index}>{value}</li>)}</ul>;
}

export function Breadcrumb({ current }: { current: string }) {
  return <nav aria-label="Breadcrumb" className="breadcrumb">
    <Link href="/">Home</Link><span aria-hidden="true">/</span>
    <Link href="/education">Education</Link><span aria-hidden="true">/</span>
    <span aria-current="page">{current}</span>
  </nav>;
}

export function EducationReturn() {
  return <PressLink href="/education" className="button button-quiet"><ArrowLeft size={16} aria-hidden="true" /> Back to Education</PressLink>;
}

export function CopyParagraphs({ text }: { text: string }) {
  return text.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>);
}

export function SectionContent({ section }: { section: Section }) {
  return <div className="section-copy">
    {section.body && <CopyParagraphs text={section.body} />}
    {!!section.items.length && <ul className="detail-list">{section.items.map((item, index) => <li key={index}>{item}</li>)}</ul>}
  </div>;
}

export function Media({ id, art, alt = "", mime, ownerPreview = false }: { id?: string; art?: string; alt?: string; mime?: string; ownerPreview?: boolean }) {
  if (!id && !art) return null;
  const url = id ? (ownerPreview ? "/api/v1/admin/media/" + encodeURIComponent(id) + "/file" : publicMediaPath(id, mime)) : publicPath("/art/" + art);
  if (mime === "application/pdf") return <ExternalLink href={url} className="button button-quiet"><FileText size={16} aria-hidden="true" />{ownerPreview ? "Open certificate PDF" : "View certificate PDF"}</ExternalLink>;
  return <Image className="inline-media" width={800} height={460} src={url} alt={alt} unoptimized />;
}
