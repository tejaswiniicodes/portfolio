"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { PublicHeader, RevealSections, Wheel } from "./motion";
import { useReducedMotion } from "./motion-preference";
import { ScrollSurface } from "./scroll-surface";

export function PublicSite({ name, children }: { name: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return <MotionConfig reducedMotion={reduced ? "always" : "never"}>
    <div className="public-site">
      <PublicHeader name={name} />
      <ScrollSurface>{children}</ScrollSurface>
      <Wheel />
      <div id="public-overlays" />
      <RevealSections />
    </div>
  </MotionConfig>;
}
