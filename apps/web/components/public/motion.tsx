"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { publicPath } from "@/lib/public-paths";
import { Menu, X } from "lucide-react";
import { gsap } from "gsap";
import { animate, AnimatePresence, motion, stagger, useIsPresent } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motionEvent, motionQuery, reducedMotion, syncMotion, syncStoredMotion, toggleMotion, useReducedMotion } from "./motion-preference";
import { PressButton, PressLink } from "./press-feedback";
import { displayedScroll, listenToScroll } from "./scroll-surface";

let retainedWheelAngle: number | undefined;

const links = [
  ["Home", "/"], ["About", "/about"], ["Skills", "/skills"], ["Projects", "/projects"],
  ["Experience", "/experience"], ["Education", "/education"], ["Contact", "/contact"],
] as const;
const activeLink = (path: string, href: string) => path === href || href !== "/" && path.startsWith(href + "/");

export function Stripes({ className = "" }: { className?: string }) {
  return <span className={"m-stripes " + className} aria-hidden="true"><i /><i /><i /></span>;
}

export function HeroContours() {
  const contour = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = contour.current;
    const hero = svg?.closest(".home-hero");
    if (!svg || !hero) return;
    const pointer = matchMedia("(hover: hover) and (pointer: fine)");
    let queued = false;
    let x = 0;
    let y = 0;
    function render() {
      gsap.ticker.remove(render);
      queued = false;
      svg!.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    }
    function move(event: Event) {
      if (!(event instanceof PointerEvent) || event.pointerType !== "mouse" || !pointer.matches || reducedMotion() || document.hidden) return;
      const bounds = hero!.getBoundingClientRect();
      x = ((event.clientX - bounds.left) / bounds.width - .5) * 9;
      y = ((event.clientY - bounds.top) / bounds.height - .5) * 7;
      if (!queued) {
        queued = true;
        gsap.ticker.add(render);
      }
    }
    function reset() {
      gsap.ticker.remove(render);
      queued = false;
      svg!.style.removeProperty("transform");
    }
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", reset);
    window.addEventListener(motionEvent, reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      window.removeEventListener(motionEvent, reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);
  return <div className="contour-frame" aria-hidden="true">
    <svg ref={contour} className="contours" viewBox="0 0 1280 620" preserveAspectRatio="none" fill="none">
      <path d="M-60 160C240 120 520 220 820 150S1180 130 1340 110M-60 240C260 200 540 295 860 230S1200 210 1340 195M-60 320C280 285 560 370 900 305S1210 290 1340 275" stroke="currentColor" strokeWidth="1" />
    </svg>
  </div>;
}

function MotionToggle() {
  const reduce = useReducedMotion();
  return <PressButton className="motion-toggle" type="button" role="switch" aria-checked={reduce} onClick={toggleMotion}>
    <span className="switch-track" aria-hidden="true"><i /></span> Reduce motion
  </PressButton>;
}

function MobileNavigation({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  return <motion.nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation" aria-hidden={!present || undefined} inert={!present}
    initial={reduced ? false : { opacity: .88, y: -6 }}
    animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 1 } : { opacity: 0, y: -5 }}
    transition={{ duration: reduced ? 0 : .18, ease: "easeOut" }}>
    {children}
  </motion.nav>;
}

export function PublicHeader({ name }: { name: string }) {
  const path = usePathname().replace(/\/$/, "") || "/";
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === path;
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = matchMedia(motionQuery);
    media.addEventListener("change", syncMotion);
    window.addEventListener("storage", syncStoredMotion);
    syncMotion();
    return () => {
      media.removeEventListener("change", syncMotion);
      window.removeEventListener("storage", syncStoredMotion);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuPath(null);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

  useEffect(() => {
    let queued = false;
    function render() {
      gsap.ticker.remove(render);
      queued = false;
      const root = document.documentElement;
      const height = root.scrollHeight - root.clientHeight;
      if (progress.current) progress.current.style.transform = "scaleX(" + (height > 0 ? Math.max(0, Math.min(1, displayedScroll() / height)) : 0) + ")";
    }
    function measure() {
      if (queued) return;
      queued = true;
      gsap.ticker.add(render);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    const stopListening = listenToScroll(measure);
    measure();
    return () => {
      resize.disconnect();
      stopListening();
      gsap.ticker.remove(render);
    };
  }, [path]);

  const navLinks = (mobile = false) => links.map(([label, href]) =>
    <Link key={href} href={href} aria-current={activeLink(path, href) ? "page" : undefined} onClick={mobile ? () => setMenuPath(null) : undefined}>{label}</Link>);
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label={name + " — Home"} onClick={() => setMenuPath(null)}>
            <span className="monogram" aria-hidden="true">TK<Stripes /></span>
            <span>{name}</span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">{navLinks()}</nav>
          <div className="header-actions"><MotionToggle /><PressLink href="/contact" className="button header-contact">Let’s Talk</PressLink></div>
          <PressButton ref={toggleRef} type="button" className="menu-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setMenuPath(open ? null : path)}>
            {open ? <X /> : <Menu />}
          </PressButton>
        </div>
        <div className="scroll-track" aria-hidden="true"><div ref={progress} /></div>
        <AnimatePresence>{open && <MobileNavigation>{navLinks(true)}<MotionToggle /></MobileNavigation>}</AnimatePresence>
      </header>
    </>
  );
}

export function Wheel() {
  const path = usePathname();
  const widget = useRef<HTMLDivElement>(null);
  const rotor = useRef<HTMLImageElement>(null);
  const angle = useRef(0);
  useLayoutEffect(() => {
    const element = rotor.current;
    const holder = widget.current;
    if (!element || !holder) return;
    let clearanceQueued = false;
    let untilPaint = 2;
    let navigationTimer = 0;
    let armed = false;
    let last = displayedScroll();
    const routeAtMount = window.location.pathname;
    if (retainedWheelAngle === undefined) {
      try {
        const stored = Number(sessionStorage.getItem("tk-wheel-angle"));
        if (Number.isFinite(stored)) retainedWheelAngle = stored;
      } catch {}
    }
    angle.current = retainedWheelAngle ?? angle.current;
    element.style.transform = "rotate(" + angle.current + "deg)";
    function saveAngle() {
      try { sessionStorage.setItem("tk-wheel-angle", String(angle.current)); } catch {}
    }
    function checkClearance() {
      gsap.ticker.remove(checkClearance);
      clearanceQueued = false;
      if (!holder) return;
      const { left, top, width, height } = holder.getBoundingClientRect();
      const content = "a,button,input,textarea,select,summary,label,p,li,h1,h2,h3,output,.chip,.facts-line";
      const samples = [[.5, .5], [.77, .26], [.77, .74], [.94, .5], [.25, .74]];
      const overlaps = samples.some(([x, y]) =>
        document.elementFromPoint(left + x * width, top + y * height)?.closest(content),
      );
      holder.style.setProperty("--wheel-opacity", overlaps ? ".23" : ".92");
    }
    function scheduleClearance() {
      if (clearanceQueued) return;
      clearanceQueued = true;
      gsap.ticker.add(checkClearance);
    }
    function onScroll(resync: boolean) {
      const position = displayedScroll();
      const delta = position - last;
      last = position;
      scheduleClearance();
      if (resync || !delta || !armed || window.location.pathname !== routeAtMount || reducedMotion() || document.hidden) return;
      angle.current += delta * .35;
      retainedWheelAngle = angle.current;
      element!.style.transform = "rotate(" + angle.current.toFixed(3) + "deg)";
    }
    function stop() {
      last = displayedScroll();
    }
    function navigationStart() {
      armed = false;
      stop();
      saveAngle();
      window.clearTimeout(navigationTimer);
      navigationTimer = window.setTimeout(() => {
        last = displayedScroll();
        armed = true;
      }, 800);
    }
    function followLink(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const destination = new URL(link.href);
      if (destination.origin === window.location.origin && destination.pathname !== window.location.pathname) navigationStart();
    }
    function afterPaint() {
      untilPaint -= 1;
      if (untilPaint) return;
      gsap.ticker.remove(afterPaint);
      last = displayedScroll();
      armed = true;
      checkClearance();
    }
    gsap.ticker.add(afterPaint);
    const stopListening = listenToScroll(onScroll);
    window.addEventListener("resize", scheduleClearance);
    window.addEventListener("pagehide", saveAngle);
    document.addEventListener("click", followLink, true);
    window.addEventListener("popstate", navigationStart, true);
    document.addEventListener("focusin", scheduleClearance);
    window.addEventListener(motionEvent, stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      gsap.ticker.remove(afterPaint);
      gsap.ticker.remove(checkClearance);
      window.clearTimeout(navigationTimer);
      stopListening();
      window.removeEventListener("resize", scheduleClearance);
      window.removeEventListener("pagehide", saveAngle);
      document.removeEventListener("click", followLink, true);
      window.removeEventListener("popstate", navigationStart, true);
      document.removeEventListener("focusin", scheduleClearance);
      window.removeEventListener(motionEvent, stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [path]);
  return <div aria-hidden="true" className="wheel-widget" ref={widget}><Image ref={rotor} data-scroll-wheel src={publicPath("/art/wheel.png")} width={256} height={256} alt="" unoptimized priority /></div>;
}

const revealed = new WeakSet<Element>();
export function RevealSections() {
  const path = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const active = new Map<ReturnType<typeof animate>, HTMLElement[]>();
    function finish(animation: ReturnType<typeof animate>) {
      const targets = active.get(animation);
      if (!targets) return;
      active.delete(animation);
      animation.stop();
      for (const target of targets) target.style.removeProperty("transform");
    }
    function stopWhenReduced() { if (reducedMotion()) active.forEach((_, animation) => finish(animation)); }
    function stopWhenHidden() { if (document.hidden) active.forEach((_, animation) => finish(animation)); }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        revealed.add(entry.target);
        if (reducedMotion() || document.hidden) continue;
        const items = [...entry.target.querySelectorAll<HTMLElement>(":scope > .panel-grid > .panel")];
        const targets = items.length ? items : [entry.target as HTMLElement];
        const animation = animate(targets, { transform: ["translateY(9px)", "translateY(0px)"] }, {
          duration: .46, ease: [.16, 1, .3, 1], delay: stagger(.045, { from: "first" }),
        });
        active.set(animation, targets);
        void animation.then(() => finish(animation));
      }
    }, { threshold: 0.08 });
    document.querySelectorAll("[data-reveal], .hero-editorial, .page-hero-inner, .not-found-inner").forEach(element => {
      if (!revealed.has(element)) observer.observe(element);
    });
    window.addEventListener(motionEvent, stopWhenReduced);
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      observer.disconnect();
      active.forEach((_, animation) => finish(animation));
      window.removeEventListener(motionEvent, stopWhenReduced);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, [path]);
  return null;
}
