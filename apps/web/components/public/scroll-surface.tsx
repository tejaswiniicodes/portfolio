"use client";

import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { motionEvent, reducedMotion } from "./motion-preference";

type ScrollListener = (resync: boolean) => void;
const listeners = new Set<ScrollListener>();
// ScrollTrigger ignores scrub easing for 500ms after its core initializes, so ScrollSmoother's
// first wheel would snap to its destination. Burn that window before activating the smoother.
const smoothingWarmup = 560;

export function displayedScroll() {
  return ScrollSmoother.get()?.scrollTop() ?? window.scrollY;
}

export function listenToScroll(listener: ScrollListener) {
  const nativeScroll = () => { if (!ScrollSmoother.get()) listener(false); };
  listeners.add(listener);
  window.addEventListener("scroll", nativeScroll, { passive: true });
  return () => {
    listeners.delete(listener);
    window.removeEventListener("scroll", nativeScroll);
  };
}

function publishScroll(resync = false) {
  for (const listener of listeners) listener(resync);
}

export function ScrollSurface({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const syncAfterNavigation = useRef<() => void>(null);
  const path = usePathname();
  const lastPath = useRef(path);

  useLayoutEffect(() => {
    const viewport = wrapper.current;
    const page = content.current;
    if (!viewport || !page) return;

    const desktop = matchMedia("(min-width: 841px) and (hover: hover) and (pointer: fine)");
    const root = document.documentElement;
    const header = viewport.parentElement?.querySelector(".site-header");
    const overlays = viewport.parentElement?.querySelector("#public-overlays");
    const events = new AbortController();
    const { signal } = events;
    gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
    let instance: ScrollSmoother | null = null;
    let activation = 0;
    let activatedAt = 0;
    let navigationFrame = 0;
    let refreshing = false;
    let contentResize: ResizeObserver | undefined;
    let refreshTimer = 0;
    let restoreScrollStyles: (() => void) | undefined;

    function syncLock() {
      const locked = Boolean(overlays?.querySelector("dialog[open]")) ||
        (!desktop.matches && Boolean(header?.querySelector(".mobile-nav:not([hidden])")));
      instance?.paused(locked);
    }

    function beforeRefresh() { refreshing = true; }
    function afterRefresh() {
      refreshing = false;
      // ScrollSmoother's own 500ms startup skips restoring the scroll position, so its
      // first auto-resize refresh would briefly show the top of the page. Re-align once
      // the native scroll has been restored.
      if (instance && !instance.paused() && performance.now() - activatedAt < 700) {
        const top = window.scrollY;
        if (Math.abs(instance.scrollTop() - top) > 1) instance.scrollTo(top, false);
      }
      publishScroll(true);
    }

    function cancelActivation() {
      window.clearTimeout(activation);
      activation = 0;
    }

    // The smoother's own observer refreshes during its 500ms startup, when GSAP skips
    // restoring the scroll position. Measure content ourselves, after that window.
    function scheduleRefresh() {
      if (!instance) return;
      window.clearTimeout(refreshTimer);
      function refreshWhenSettled() {
        refreshTimer = 0;
        if (!instance || instance.paused()) return;
        // A refresh aligns the content to native scroll, so wait out any easing first.
        if (Math.abs(instance.scrollTop() - window.scrollY) > 1) {
          refreshTimer = window.setTimeout(refreshWhenSettled, 160);
          return;
        }
        ScrollTrigger.refresh();
      }
      refreshTimer = window.setTimeout(refreshWhenSettled, Math.max(220, smoothingWarmup - (performance.now() - activatedAt)));
    }

    function release(preservePosition: boolean) {
      cancelActivation();
      if (!instance) return;
      const ownsSurface = ScrollSmoother.get() === instance;
      const visibleTop = instance.scrollTop();
      contentResize?.disconnect();
      contentResize = undefined;
      window.clearTimeout(refreshTimer);
      refreshTimer = 0;
      if (ownsSurface) instance.kill();
      instance = null;
      ScrollTrigger.removeEventListener("refreshInit", beforeRefresh);
      ScrollTrigger.removeEventListener("refresh", afterRefresh);
      refreshing = false;
      if (ownsSurface) {
        restoreScrollStyles?.();
        if (preservePosition) window.scrollTo({ top: visibleTop, behavior: "instant" });
      }
      publishScroll(true);
    }

    function activate() {
      const top = window.scrollY;
      const styles = [root, document.body].map(element => [element, element.style.scrollBehavior] as const);
      restoreScrollStyles = () => {
        for (const [element, behavior] of styles) element.style.scrollBehavior = behavior;
      };
      instance = ScrollSmoother.create({
        wrapper: viewport, content: page,
        smooth: .65, smoothTouch: false, normalizeScroll: false, autoResize: false,
        onUpdate: () => { if (!refreshing) publishScroll(); },
        onFocusIn: (smoother, event) => {
          const target = event.target;
          if (smoother.paused() || !(target instanceof HTMLElement) || !page!.contains(target) || !target.matches(":focus-visible")) return false;
          const bounds = target.getBoundingClientRect();
          const safeTop = header?.getBoundingClientRect().bottom ?? 0;
          if (bounds.top < safeTop || bounds.top > innerHeight || (bounds.height < innerHeight - safeTop && bounds.bottom > innerHeight)) {
            smoother.scrollTo(smoother.scrollTop() + bounds.top - safeTop - 12, false);
          }
          return false;
        },
      });
      ScrollTrigger.addEventListener("refreshInit", beforeRefresh);
      ScrollTrigger.addEventListener("refresh", afterRefresh);
      instance.scrollTo(top, false);
      activatedAt = performance.now();
      contentResize = new ResizeObserver(scheduleRefresh);
      contentResize.observe(page!);
      syncLock();
      publishScroll(true);
    }

    function syncEnabled() {
      if (!desktop.matches || reducedMotion()) {
        release(true);
        return;
      }
      if (instance || activation) return;
      activation = window.setTimeout(() => {
        activation = 0;
        if (!desktop.matches || reducedMotion() || instance) return;
        activate();
      }, smoothingWarmup);
    }

    function adoptViewportScroll() {
      // Native focus and scrollIntoView can scroll the fixed wrapper. Transfer that offset to the page.
      if (!instance || instance.paused() || !viewport?.scrollTop) return;
      const top = instance.scrollTop() + viewport.scrollTop;
      viewport.scrollTop = 0;
      instance.scrollTo(top, false);
    }

    function syncRoute() {
      cancelAnimationFrame(navigationFrame);
      navigationFrame = requestAnimationFrame(() => {
        if (!instance || instance.paused()) return;
        const top = window.scrollY;
        ScrollTrigger.refresh();
        instance.scrollTo(top, false);
        publishScroll(true);
      });
    }

    function followFragment(event: MouseEvent) {
      if (!instance || instance.paused() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const url = new URL(anchor.href);
      if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
      let fragment: string;
      try { fragment = decodeURIComponent(url.hash.slice(1)); } catch { return; }
      const target = document.getElementById(fragment);
      if (!target || !page!.contains(target)) return;

      event.preventDefault();
      if (location.hash !== url.hash) history.pushState(null, "", url.hash);
      const padding = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      instance.scrollTo(instance.scrollTop() + target.getBoundingClientRect().top - padding, false);
      target.focus({ preventScroll: true });
    }

    const overlayObserver = new MutationObserver(syncLock);
    const observation = { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "hidden"] };
    if (overlays) overlayObserver.observe(overlays, observation);
    if (header) overlayObserver.observe(header, observation);
    document.addEventListener("click", followFragment, { signal });
    document.addEventListener("focusin", adoptViewportScroll, { capture: true, signal });
    viewport.addEventListener("scroll", adoptViewportScroll, { passive: true, signal });
    desktop.addEventListener("change", syncEnabled, { signal });
    window.addEventListener(motionEvent, syncEnabled, { signal });
    window.addEventListener("popstate", syncRoute, { signal });
    window.addEventListener("pageshow", syncRoute, { signal });
    syncAfterNavigation.current = syncRoute;
    syncEnabled();
    return () => {
      events.abort();
      overlayObserver.disconnect();
      cancelAnimationFrame(navigationFrame);
      syncAfterNavigation.current = null;
      release(false);
    };
  }, []);

  useLayoutEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    syncAfterNavigation.current?.();
  }, [path]);

  return <div className="public-scroll-wrapper" ref={wrapper}>
    <div className="public-scroll-content" ref={content}>{children}</div>
  </div>;
}
