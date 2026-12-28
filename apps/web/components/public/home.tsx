import { ArrowRight, BookOpen, Code2, Database, Mail } from "lucide-react";
import { homeSectionKeys, type PublishedPortfolio } from "@portfolio/shared";
import { recordsOf, siteName } from "@/lib/portfolio";
import { ContactForm, CopyEmail } from "./contact-form";
import { SectionHeading } from "./content-views";
import { HeroContours, Stripes } from "./motion";
import { Projects } from "./projects";
import { PressAnchor, PressLink } from "./press-feedback";
import { Tachometer } from "./tachometer";
import { Chips, phoneDisplay, ResumeLink } from "./ui";

export function Home({ portfolio }: { portfolio: PublishedPortfolio & { unavailable: boolean } }) {
  const profile = recordsOf(portfolio, "profile")[0]?.data;
  const contact = recordsOf(portfolio, "contact")[0]?.data;
  const settings = recordsOf(portfolio, "settings")[0]?.data;
  const resume = recordsOf(portfolio, "resume").length > 0;
  const education = recordsOf(portfolio, "education").find(({ slug }) => slug === "btech");
  const projects = recordsOf(portfolio, "project").filter(({ data }) => data.featured);
  const toolkit = recordsOf(portfolio, "skill").filter(({ data }) => data.featured);
  const activeTopics = toolkit.filter(({ data }) => /learning/i.test(data.status));
  const sections = settings?.homeSections ?? homeSectionKeys.map(key => ({ key, visible: true }));
  const visible = (key: typeof homeSectionKeys[number]) => sections.some(section => section.key === key && section.visible);
  const intro = profile?.sections[0];
  const activeLearning = profile?.sections.find(section => section.title === "Active focus & next steps");
  const name = (profile?.title || siteName).split(/\s+/);
  const firstNames = name.slice(0, -1).join(" ");
  const lastName = name.at(-1);
  const facts = [
    { label: "B.Tech CSE", value: education?.data.period },
    { label: "Based in", value: profile?.location },
    { label: "Long-term direction", value: profile?.interests.find(interest => /machine learning/i.test(interest)) },
  ].filter(fact => fact.value);
  return <>
    <section className="home-hero" aria-labelledby="hero-heading">
      <HeroContours />
      <div className="site-wrap hero-grid">
        <div className="hero-editorial">
          {profile?.eyebrow && <p className="eyebrow">{profile.eyebrow}</p>}
          <h1 id="hero-heading">{firstNames && <>{firstNames} </>}<span>{lastName}</span></h1>
          <Stripes className="hero-stripes" />
          {profile?.hero && <p className="hero-tagline">{profile.hero}</p>}
          {profile?.intro && <p className="hero-intro">{profile.intro}</p>}
          {portfolio.unavailable && <p className="muted" role="status">The portfolio content service is temporarily unavailable.</p>}
          <div className="action-row hero-actions">
            {visible("work") && projects.length > 0 ? <PressAnchor href="#projects" className="button button-primary">Explore My Work <ArrowRight size={16} aria-hidden="true" /></PressAnchor> : <PressLink href="/projects" className="button button-primary">Explore My Work <ArrowRight size={16} aria-hidden="true" /></PressLink>}
            {visible("contact") && contact ? <PressAnchor href="#contact" className="button">Let’s Connect</PressAnchor> : <PressLink href="/contact" className="button">Let’s Connect</PressLink>}
            {visible("about") && intro ? <PressAnchor href="#about" className="button button-quiet">Explore My Journey</PressAnchor> : <PressLink href="/about" className="button button-quiet">Explore My Journey</PressLink>}
            {resume && <ResumeLink />}
          </div>
        </div>
        <Tachometer availability={profile?.availability} role={profile?.role} primaryFocus={profile?.primaryFocus} nextFocus={profile?.nextFocus} />
      </div>
    </section>
    {!!facts.length && <section className="quick-facts" aria-label="Quick facts"><div className="site-wrap">
      {facts.map(({ label, value }) => <div key={label}><strong>{value}</strong><span className="eyebrow muted">{label}</span></div>)}
    </div></section>}
    {sections.filter(section => section.visible).map(({ key }) => {
      switch (key) {
        case "work":
          return projects.length > 0 && <section className="site-wrap public-section home-work" id="projects" tabIndex={-1} key={key} data-reveal>
            <SectionHeading label="Selected work" title="Engineering through practice" action={<PressLink className="button button-quiet" href="/projects">View All Projects <ArrowRight size={16} aria-hidden="true" /></PressLink>} />
            <Projects projects={projects} assets={portfolio.assets} compact />
          </section>;
        case "about":
          return intro && <section className="section-band" id="about" tabIndex={-1} key={key} data-reveal>
            <div className="site-wrap public-section split-about">
              <div className="about-opening"><SectionHeading label="Beyond the code" title={intro.title} /><p>{intro.body}</p><PressLink className="button button-quiet" href="/about">More About Me <ArrowRight size={16} aria-hidden="true" /></PressLink></div>
              {activeTopics.length > 0 && <div className="panel journey-card">
                <p className="eyebrow">Learning journey</p><h3>From frontend to full-stack &amp; AI</h3>
                <ol>{[...toolkit.filter(({ data }) => data.category === "Frontend").slice(0, 2), ...activeTopics.slice(0, 3)].map(({ slug, data }) => <li key={slug}>{data.title}</li>)}</ol>
              </div>}
            </div>
          </section>;
        case "toolkit":
          return toolkit.length > 0 && <section className="site-wrap public-section" key={key} data-reveal>
            <SectionHeading label="Technical toolkit" title="Skills & active foundations" action={<PressLink className="button button-quiet" href="/skills">Explore Skills</PressLink>} />
            <div className="grid-four panel-grid">{[...Map.groupBy(toolkit, entry => entry.data.category)].map(([category, skills], index) => {
              const Icon = [Code2, Database, BookOpen, Code2][index % 4];
              return <article className="panel toolkit-card" key={category}><Icon className="accent-icon" size={20} aria-hidden="true" /><h3>{category}</h3><Chips values={skills.map(({ data }) => data.title)} /></article>;
            })}</div>
          </section>;
        case "learning":
          return activeLearning && activeLearning.items.length > 0 && <section className="section-band" key={key} data-reveal><div className="site-wrap public-section">
            <SectionHeading label="Currently in the garage" title="What I’m actively building & studying" />
            <div className="grid-three panel-grid">{activeLearning.items.map((item, index) => {
              const [title, ...description] = item.split(" — ");
              return <article className="panel" key={index}><h3>{title}</h3>{description.length > 0 && <p>{description.join(" — ")}</p>}</article>;
            })}</div>
          </div></section>;
        case "contact":
          return contact && <section className="section-band" id="contact" tabIndex={-1} key={key} data-reveal>
            <div className="site-wrap public-section contact-layout">
              <div className="about-opening"><SectionHeading label="Let’s build something thoughtful" title={contact.title} /><p>{contact.summary}</p>
                <a className="plain-link" href={"mailto:" + contact.email}><Mail size={17} aria-hidden="true" /> {contact.email}</a>
                <CopyEmail email={contact.email} />
                <p>{[contact.phone ? phoneDisplay(contact.phone) : "", contact.location].filter(Boolean).join(" · ")}</p>
              </div>
              <ContactForm email={contact.email} />
            </div>
          </section>;
      }
    })}
  </>;
}
