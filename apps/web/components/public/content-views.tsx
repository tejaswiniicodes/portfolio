import { BadgeCheck, BookOpen, Braces, Code2, Database, GraduationCap, Lightbulb, MapPin, Network, Wrench } from "lucide-react";
import { compareCertificationOrder, compareLearningOrder, type PublishedPortfolio, type PublishedRecord, type Section } from "@portfolio/shared";
import { recordsOf } from "../../lib/portfolio";
import { Breadcrumb, Chips, CopyParagraphs, EducationReturn, ExternalLink, Media, PageHeading, SectionContent } from "./ui";
import { PressLink } from "./press-feedback";

type LearningRecord = Extract<PublishedRecord, { kind: "experience" | "achievement" }>;
type EducationRecord = Extract<PublishedRecord, { kind: "education" }>;
const learningRank = ({ kind, slug, data }: LearningRecord) => ({ kind, slug, order: data.order, certificationOrder: data.certificationOrder });

export function SectionHeading({ label, title, action }: { label?: string; title: string; action?: React.ReactNode }) {
  return <div className="section-heading"><div>
    {label && <p className="eyebrow">{label}</p>}<h2>{title}</h2>
  </div>{action}</div>;
}

export function ContentNotice({ unavailable, entity }: { unavailable: boolean; entity: string }) {
  return <p className="panel content-notice" role={unavailable ? "status" : undefined}>{unavailable ? "The portfolio service is temporarily unavailable. Please try again shortly." : "No " + entity + " has been published yet."}</p>;
}

function AboutGroup({ section, index }: { section: Section; index: number }) {
  const labels = ["What I value", "Learning journey", "A personal perspective", "Currently in the garage"];
  const Icon = [Lightbulb, Network, BookOpen, Wrench][index % 4];
  return <section className="site-wrap public-section about-group" data-reveal>
    <SectionHeading label={labels[index]} title={section.title} />
    {section.body && <CopyParagraphs text={section.body} />}
    {section.items.length > 0 && <div className={"panel-grid " + (index === 0 ? "grid-four" : index === 1 ? "about-timeline" : "grid-three")}>
      {section.items.map((item, i) => {
        const separator = item.indexOf(" — ");
        return <article className="panel" key={i}>
          <Icon size={20} className="accent-icon" aria-hidden="true" />
          {separator >= 0 ? <><h3>{item.slice(0, separator)}</h3><p>{item.slice(separator + 3)}</p></> : <p>{item}</p>}
        </article>;
      })}
    </div>}
  </section>;
}

export function AboutView({ portfolio }: { portfolio: PublishedPortfolio & { unavailable: boolean } }) {
  const profile = recordsOf(portfolio, "profile")[0]?.data;
  const sections = profile?.sections ?? [];
  const narrative = sections[0];
  const quote = sections[1];
  return <>
    <section className="page-hero">
      <div className="site-wrap public-section split-about">
        <div className="about-opening">
          <p className="eyebrow">About me</p>
          <h1>{narrative?.title || "About"}</h1>
          {profile?.biography && <CopyParagraphs text={profile.biography} />}
          {!profile && <ContentNotice unavailable={portfolio.unavailable} entity="biography" />}
        </div>
        {profile && <div className="panel about-quote">
          <Media id={profile.assetId} art={profile.art} alt={profile.assetId ? portfolio.assets[profile.assetId]?.alt : undefined} />
          {quote && <><p className="eyebrow">{quote.title}</p><blockquote>{quote.body}</blockquote></>}
          <Chips values={profile.interests} />
        </div>}
      </div>
    </section>
    {sections.slice(2).map((section, index) => <AboutGroup key={index} section={section} index={index} />)}
  </>;
}

export function SkillsView({ portfolio }: { portfolio: PublishedPortfolio & { unavailable: boolean } }) {
  const skills = recordsOf(portfolio, "skill");
  const groups = Map.groupBy(skills, ({ data }) => data.category || "Other skills");
  const learning = skills.filter(({ data }) => /learning/i.test(data.status));
  const icons = [Code2, Braces, Wrench, BookOpen];
  return <>
    <section className="page-hero"><div className="site-wrap public-section split-about">
      <div className="about-opening"><p className="eyebrow">Technical toolkit</p><h1>Honest depth, built step by step.</h1>
        <p className="page-intro">These groups reflect how I use the tools in projects, coursework, and ongoing learning.</p></div>
      {learning.length > 0 && <div className="panel learning-panel"><p className="eyebrow">Learning now</p>
        <p>Expanding from React and TypeScript interfaces into full-stack APIs, databases, data structures, and Python-based machine learning.</p>
        <Chips values={learning.map(item => item.data.title)} />
      </div>}
    </div></section>
    <section className="site-wrap public-section">
      {skills.length ? <div className="grid-two">{[...groups.entries()].map(([category, group], index) => {
        const Icon = icons[index % icons.length];
        const descriptions = [...new Set(group.map(item => item.data.summary).filter(Boolean))];
        return <article key={category} className="panel skill-panel" data-reveal>
          <div className="card-head"><div><p className="eyebrow">{group[0].data.status}</p><h2>{category}</h2></div><Icon className="accent-icon" size={24} aria-hidden="true" /></div>
          {descriptions.length === 1 && <p>{descriptions[0]}</p>}
          <ul className="chip-row">{group.map(({ data, slug }) => <li className="chip" key={slug} title={data.status}>{data.title}</li>)}</ul>
          {descriptions.length > 1 && <ul className="detail-list">{group.map(({ data, slug }) => data.summary && <li key={slug}><strong>{data.title}</strong> · {data.summary}</li>)}</ul>}
        </article>;
      })}</div> : <ContentNotice unavailable={portfolio.unavailable} entity="skill" />}
    </section>
  </>;
}

export function learningEntries(portfolio: PublishedPortfolio): LearningRecord[] {
  return [...recordsOf(portfolio, "experience"), ...recordsOf(portfolio, "achievement")].sort((a, b) => compareLearningOrder(learningRank(a), learningRank(b)));
}

function Credential({ entry, portfolio, small = false, ownerPreview = false }: { entry: LearningRecord; portfolio: PublishedPortfolio; small?: boolean; ownerPreview?: boolean }) {
  const { data } = entry;
  const file = data.assetId ? portfolio.assets[data.assetId] : undefined;
  const completed = /^(completed|credential earned)/i.test(data.status);
  return <article className={"panel timeline-card" + (small ? " credential-card" : "")} data-reveal>
    <header className="card-head">
      <div>{data.category && <p className="eyebrow">{data.category}</p>}<h2>{data.title}</h2></div>
      {data.status && <span className={"status-chip" + (completed ? " is-complete" : "")}>{data.status}</span>}
    </header>
    {ownerPreview && <span className="chip">Saved draft</span>}
    <div className="facts-line">{[data.organization, data.period, data.location].filter(Boolean).join(" · ")}</div>
    {data.summary && <p>{data.summary}</p>}
    <Chips values={data.tags} />
    {data.sections.length > 0 && <details className="entry-details"><summary>View details</summary>
      {data.sections.map((section, index) => <section key={index}><h3>{section.title}</h3><SectionContent section={section} /></section>)}
    </details>}
    {file && (file.mime === "application/pdf" ? <Media id={data.assetId} mime={file.mime} ownerPreview={ownerPreview} /> :
      <details className="entry-details"><summary>View certificate</summary><Media id={data.assetId} alt={file.alt} mime={file.mime} ownerPreview={ownerPreview} /></details>)}
    {data.link && <ExternalLink href={data.link} className="button button-quiet">Verification or programme link</ExternalLink>}
    {data.secondaryLink && <ExternalLink href={data.secondaryLink} className="button button-quiet">Related information</ExternalLink>}
  </article>;
}

export function ExperienceView({ portfolio }: { portfolio: PublishedPortfolio & { unavailable: boolean } }) {
  const entries = learningEntries(portfolio);
  return <>
    <PageHeading eyebrow="Experience & Achievements" title="Certifications, programmes & hands-on learning" description="Structured programmes, certifications, hackathons, workshops, and independent cloud practice." />
    <div className="site-wrap public-section">
      {entries.length ? <div className="learning-timeline">{entries.map(entry => <Credential key={entry.slug} entry={entry} portfolio={portfolio} />)}</div>
        : <ContentNotice unavailable={portfolio.unavailable} entity="experience or achievement" />}
    </div>
  </>;
}

export function EducationView({ portfolio }: { portfolio: PublishedPortfolio & { unavailable: boolean } }) {
  const education = recordsOf(portfolio, "education");
  const interests = education.find(({ slug }) => slug === "btech")?.data.sections.find(section => section.title === "Academic Interests");
  const learning = learningEntries(portfolio)
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured));
  return <>
    <PageHeading eyebrow="Education" title="Academic foundations & core interests" description="Building a disciplined computer science foundation, pairing university coursework in core systems with a long-term focus on AI and machine learning." />
    <div className="site-wrap public-section education-columns">
      <section className="education-timeline" aria-label="Academic qualifications">
        {education.map(({ slug, data }) => <article className="panel timeline-card" key={slug} data-reveal>
          <div className="card-head"><div><p className="eyebrow">{data.category}</p><h2>{data.title}</h2></div><GraduationCap size={25} className="accent-icon" aria-hidden="true" /></div>
          {data.organization && <p className="facts-line">{data.organization}</p>}
          {(data.period || data.result) && <div className="education-meta"><span>{data.period}</span>{data.result && <strong>{data.result}</strong>}</div>}
          {data.summary && <p>{data.summary}</p>}
          {["btech", "hsc", "ssc"].includes(slug) ? <PressLink href={"/education/" + slug} className="button button-quiet">View More<span className="sr-only"> about {data.title}</span></PressLink> :
            data.sections.length > 0 && <details className="entry-details"><summary>View More</summary>{data.sections.map((section, index) => <section key={index}><h3>{section.title}</h3><SectionContent section={section} /></section>)}</details>}
        </article>)}
        {!education.length && <ContentNotice unavailable={portfolio.unavailable} entity="qualification" />}
      </section>
      <aside className="education-aside">
        {interests && <section className="panel"><h2><Database size={19} aria-hidden="true" /> {interests.title}</h2><SectionContent section={interests} /></section>}
        <section className="panel"><h2><BadgeCheck size={20} aria-hidden="true" /> Certifications &amp; Learning</h2>
          {learning.slice(0, 3).map(entry => <p key={entry.slug}>{entry.data.title}{entry.data.status && <small>{entry.data.status}</small>}</p>)}
          <PressLink className="button button-quiet" href="/education/certifications">View All Certifications</PressLink>
        </section>
      </aside>
    </div>
  </>;
}

export function EducationDetail({ record, portfolio }: { record: EducationRecord; portfolio: PublishedPortfolio }) {
  const { data, slug } = record;
  const label = { btech: "B.Tech", hsc: "HSC", ssc: "SSC" }[slug] ?? data.category;
  const detail = slug === "btech" && data.title === "B.Tech, Computer Science" ? "B.Tech in Computer Science" : data.title;
  return <>
    <div className="page-hero"><div className="site-wrap page-hero-inner">
      <Breadcrumb current={label} />
      {data.category && <p className="eyebrow">{data.category}</p>}
      <h1>{detail}</h1>
      {data.organization && <p className="entity-location"><MapPin size={17} aria-hidden="true" />{data.organization}</p>}
      {data.summary && <p className="page-intro">{data.summary}</p>}
      <div className="action-row">{data.period && <span className="chip">{data.period}</span>}{data.result && <span className="chip">{data.result}</span>}{data.status && <span className="status-chip">{data.status}</span>}</div>
    </div></div>
    <section className="site-wrap public-section">
      <div className="grid-two detail-grid">{data.sections.map((section, index) => <article className="panel" key={index} data-reveal><h2>{section.title}</h2><SectionContent section={section} /></article>)}</div>
      <Media id={data.assetId} art={data.art} alt={data.assetId ? portfolio.assets[data.assetId]?.alt : undefined} />
      <EducationReturn />
    </section>
  </>;
}

export function CertificationsView({ portfolio, preview }: { portfolio: PublishedPortfolio & { unavailable: boolean }; preview?: Pick<LearningRecord, "kind" | "slug"> }) {
  const entries = learningEntries(portfolio).sort((a, b) => compareCertificationOrder(learningRank(a), learningRank(b)));
  return <>
    <div className="page-hero"><div className="site-wrap page-hero-inner">
      <Breadcrumb current="Certifications & Learning" />
      <p className="eyebrow">Education</p><h1>Certifications &amp; Learning</h1>
      <p className="page-intro">Completed certifications, workshop participation, hands-on labs, and ongoing programmes.</p>
    </div></div>
    <section className="site-wrap public-section">
      {entries.length ? <div className="grid-two detail-grid">{entries.map(entry => <Credential key={entry.kind + "/" + entry.slug} entry={entry} portfolio={portfolio} small
        ownerPreview={preview?.kind === entry.kind && preview.slug === entry.slug} />)}</div> :
        <ContentNotice unavailable={portfolio.unavailable} entity="credential" />}
      <EducationReturn />
    </section>
  </>;
}
