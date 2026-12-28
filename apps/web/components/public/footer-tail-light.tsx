"use client";

import { useEffect, useRef } from "react";

export function FooterTailLight() {
  const divider = useRef<HTMLDivElement>(null);
  const reflection = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const light = divider.current;
    const movingLight = reflection.current;
    if (!light || !movingLight || !("IntersectionObserver" in window)) return;

    const syncVisibility = () => light.toggleAttribute("data-tab-hidden", document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry.isIntersecting && entry.intersectionRatio > 0;
      if (inView && !light.hasAttribute("data-in-view")) {
        const animations = movingLight.getAnimations();
        const [entrySweep] = animations;
        if (entrySweep?.effect?.getComputedTiming().progress === 1) {
          for (const animation of animations) animation.currentTime = 0;
        }
      }
      light.toggleAttribute("data-in-view", inView);
    }, { threshold: 0.1 });

    syncVisibility();
    observer.observe(light);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  return <div ref={divider} className="footer-tail-light" aria-hidden="true">
    <span className="footer-tail-guide" />
    <span ref={reflection} className="footer-tail-highlight" />
  </div>;
}
