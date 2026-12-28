"use client";

import { Braces, ChartNoAxesColumnIncreasing, Layers3, Search, X } from "lucide-react";
import { motion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { PublishedPortfolio, PublishedRecord } from "@portfolio/shared";
import { Chips, ExternalLink, Media, PageHeading, SectionContent } from "./ui";
import { reducedMotion, useReducedMotion } from "./motion-preference";
import { PressButton } from "./press-feedback";
import { ProjectTimeline } from "./project-timeline";

type Project = Extract<PublishedRecord, { kind: "project" }>;
const ExpensePreview = lazy(() => import("./expense-preview"));
const dialogMotion = { open: { opacity: 1, y: 0 }, closed: { opacity: 0, y: 8 } };

function SamplePanel({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return <section className="panel sample-panel" aria-label="Expense Tracker sample preview">
    <div className="preview-tools">
      <div><p className="eyebrow">Interactive preview · Sample data</p><h3>{title} — Visual Breakdown</h3></div>
      <PressButton type="button" className="button button-primary" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Reset Preview" : "Load Interactive Preview"}</PressButton>
    </div>
    {open ? <Suspense fallback={<p role="status">Loading sample data…</p>}><ExpensePreview /></Suspense> :
      <p>Explore a sample monthly expense breakdown.</p>}
  </section>;
}

function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--tilt-x", (0.5 - (event.clientY - box.top) / box.height) * 5 + "deg");
  event.currentTarget.style.setProperty("--tilt-y", ((event.clientX - box.left) / box.width - 0.5) * 5 + "deg");
}

export function Projects({ projects, assets, compact = false, previewSlug }: { projects: Project[]; assets: PublishedPortfolio["assets"]; compact?: boolean; previewSlug?: string }) {
  const CardHeading = compact ? "h3" : "h2";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<Project | null>(null);
  const [closing, setClosing] = useState(false);
  const [overlays, setOverlays] = useState<HTMLElement | null>(null);
  const siteReduced = useReducedMotion();
  const reduced = Boolean(previewSlug) || siteReduced;
  const dialog = useRef<HTMLDialogElement>(null);
  const previewOverlays = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const categories = [...new Set(projects.map(project => project.data.category).filter(Boolean))];
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = projects.filter(({ data }) => {
    const searchable = [data.title, data.summary, ...data.tags, ...data.sections.flatMap(section => [section.title, section.body, ...section.items])].join(" ").toLowerCase();
    return (!category || data.category === category) && terms.every(term => searchable.includes(term));
  });
  const sample = !compact && visible.find(({ data }) => data.preview === "expense");
  const gallery = selected ? [...new Set([selected.data.assetId, ...(selected.data.screenshotIds ?? [])].filter((id): id is string => Boolean(id)))] : [];

  useEffect(() => { setOverlays(previewSlug ? previewOverlays.current : document.getElementById("public-overlays")); }, [previewSlug]);
  useEffect(() => {
    if (selected && overlays && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [selected, overlays]);
  function closeCaseStudy() {
    if (reduced) dialog.current?.close();
    else setClosing(true);
  }
  function closed() {
    setSelected(null);
    setClosing(false);
    trigger.current?.focus({ preventScroll: true });
  }
  const collection = (
    <>
      {previewSlug && <div ref={previewOverlays} />}
      {!compact && <div className="project-tools">
        <label htmlFor="project-search" className="eyebrow">Search projects
          <span className="search-wrap">
            <Search size={18} aria-hidden="true" />
            <input ref={search} id="project-search" type="search" placeholder="Filter by title, description, or tech…" value={query} onChange={event => setQuery(event.target.value)} />
            {query && <PressButton type="button" className="button button-small" aria-label="Clear search" onClick={() => { setQuery(""); search.current?.focus(); }}>Clear</PressButton>}
          </span>
        </label>
        <p className="eyebrow muted" role="status">Showing {visible.length} of {projects.length} {projects.length === 1 ? "project" : "projects"}</p>
      </div>}
      <div className="grid-two project-grid">
        {visible.map(project => {
          const { data, slug } = project;
          const cover = data.assetId ?? data.screenshotIds?.[0];
          const Symbol = data.preview ? ChartNoAxesColumnIncreasing : data.category.includes("Java") ? Braces : Layers3;
          return <motion.div key={slug} className="project-card-slot" layout={reduced ? false : "position"} transition={{ layout: { duration: .22, ease: "easeOut" } }}>
            <article className="panel project-card" onPointerMove={previewSlug ? undefined : tilt} onPointerLeave={event => {
            event.currentTarget.style.removeProperty("--tilt-x");
            event.currentTarget.style.removeProperty("--tilt-y");
          }}>
            <div className="card-head"><div>{data.category && <p className="eyebrow">{data.category}</p>}<CardHeading>{data.title}</CardHeading></div><Symbol aria-hidden="true" size={24} /></div>
            {previewSlug === slug && <span className="chip">Saved draft</span>}
            <Media id={cover} art={data.art} alt={cover ? assets[cover]?.alt : undefined} ownerPreview={previewSlug === slug} />
            {data.summary && <p>{data.summary}</p>}
            {!compact && data.sections[0]?.title === "Highlights" && <SectionContent section={data.sections[0]} />}
            <Chips values={data.tags} />
            <div className="action-row project-actions">
              <PressButton type="button" className="button button-quiet" onClick={event => {
                trigger.current = event.currentTarget;
                setSelected(project);
              }}>View Case Study<span className="sr-only"> — {data.title}</span></PressButton>
              {data.link && <ExternalLink href={data.link} className="button button-quiet">Repository</ExternalLink>}
              {data.secondaryLink && <ExternalLink href={data.secondaryLink} className="button button-quiet">Live Demo</ExternalLink>}
            </div>
            </article>
          </motion.div>;
        })}
      </div>
      {!visible.length && !compact && <div className="panel no-results">
        <h2>{projects.length ? "No matching projects" : "No projects published yet"}</h2>
        {projects.length > 0 && <><p>Try another search or reset the filters to see all published work.</p>
          <PressButton type="button" className="button" onClick={() => { setQuery(""); setCategory(""); search.current?.focus(); }}>Reset Filters</PressButton></>}
      </div>}
      {sample && <SamplePanel title={sample.data.title} />}
      {overlays && selected && createPortal(<dialog ref={dialog} className="case-dialog" aria-labelledby="case-study-title" onClose={closed} onCancel={event => {
        event.preventDefault();
        closeCaseStudy();
      }} onClick={event => {
        if (event.currentTarget === event.target) closeCaseStudy();
      }} onKeyDown={event => {
        if (event.key !== "Tab") return;
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), summary")];
        const stops = controls.filter(element => element.getClientRects().length > 0 && element.tabIndex >= 0);
        const first = stops[0];
        const last = stops.at(-1);
        if (!first || !last) return;
        const exiting = event.shiftKey ? document.activeElement === first : document.activeElement === last;
        if (exiting || !event.currentTarget.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }}>
        <motion.div className="case-dialog-panel" variants={dialogMotion}
          initial={reduced ? false : "closed"} animate={closing ? "closed" : "open"}
          transition={{ duration: reduced ? 0 : .18, ease: "easeOut" }}
          onAnimationComplete={phase => { if (phase === "closed" && closing) dialog.current?.close(); }}>
          <header className="card-head">
            <div><p className="eyebrow">Under the hood · Case study</p><h2 id="case-study-title">{selected.data.title}</h2></div>
            <PressButton type="button" className="icon-button" aria-label="Close case study" autoFocus onClick={closeCaseStudy}><X size={22} /></PressButton>
          </header>
          {selected.data.summary && <p>{selected.data.summary}</p>}
          <Chips values={selected.data.tags} />
          {gallery.length > 0 && <section className="case-section">
            <h3>Project screenshots</h3>
            <div className={gallery.length > 1 ? "grid-two" : undefined}>
              {gallery.map(id => <Media key={id} id={id} alt={assets[id]?.alt} ownerPreview={previewSlug === selected.slug} />)}
            </div>
          </section>}
          {selected.data.sections.map((section, index) => <section key={index} className="case-section"><h3>{section.title}</h3><SectionContent section={section} /></section>)}
          <ProjectTimeline milestones={selected.data.timeline} />
          {compact && selected.data.preview === "expense" && <SamplePanel title={selected.data.title} />}
        </motion.div>
      </dialog>, overlays)}
    </>
  );
  if (compact) return collection;
  return <>
    <PageHeading eyebrow="Selected work" title="Engineering through practice" description="A focused collection of Python data analysis, Java object-oriented coursework, and frontend explorations, documented around what each build taught me.">
      {categories.length > 0 && <div className="action-row project-filters" role="group" aria-label="Filter projects by category">
        <PressButton type="button" className="button" aria-pressed={!category} onClick={() => setCategory("")}>All Work</PressButton>
        {categories.map(value => <PressButton key={value} type="button" className="button" aria-pressed={category === value} onClick={() => setCategory(value)}>{value}</PressButton>)}
      </div>}
    </PageHeading>
    <div className="site-wrap public-section">{collection}</div>
  </>;
}
