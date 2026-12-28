"use client";

import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { profileFocusDefaults } from "@portfolio/shared";
import { publicPath } from "@/lib/public-paths";
import { motionEvent, reducedMotion } from "./motion-preference";

const idle = 1050;
const rpmFormat = new Intl.NumberFormat("en-US");

export function Tachometer({
  availability, role, primaryFocus = profileFocusDefaults.primaryFocus, nextFocus = profileFocusDefaults.nextFocus,
}: {
  availability?: string; role?: string; primaryFocus?: string; nextFocus?: string;
}) {
  const needle = useRef<HTMLImageElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const ring = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const gauge = ring.current;
    if (!gauge || typeof IntersectionObserver !== "function") return;
    const value = { rpm: idle };
    let timeline: gsap.core.Timeline | undefined;
    let visibility = 0;
    let armed = true;
    function render() {
      const rpm = Math.round(value.rpm);
      if (needle.current) needle.current.style.transform = "rotate(" + (-135 + rpm * 270 / 8000) + "deg)";
      if (readout.current) readout.current.value = rpmFormat.format(rpm);
      ring.current?.style.setProperty("--rev-light", String(Math.min(value.rpm / 6300, 1) * 0.36));
    }
    function settle() {
      timeline?.kill();
      timeline = undefined;
      value.rpm = idle;
      render();
    }
    function change() {
      if (reducedMotion() || document.hidden) {
        settle();
        return;
      }
      if (!armed || visibility < .5) return;
      armed = false;
      value.rpm = 0;
      render();
      timeline = gsap.timeline({ onUpdate: render, onComplete: () => { timeline = undefined; } });
      timeline.to(value, { rpm: 6350, duration: 0.54, ease: "power2.inOut" })
        .to(value, { rpm: 6250, duration: 0.12, ease: "sine.inOut" })
        .to(value, { rpm: 1015, duration: 0.92, ease: "power2.out" })
        .to(value, { rpm: idle, duration: 0.12, ease: "sine.out" });
    }
    const headerHeight = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
    const observer = new IntersectionObserver(([entry]) => {
      visibility = entry.intersectionRatio;
      if (visibility <= .1) {
        armed = true;
        settle();
      } else {
        change();
      }
    }, { rootMargin: `-${headerHeight}px 0px 0px`, threshold: [.1, .5] });
    observer.observe(gauge);
    window.addEventListener(motionEvent, change);
    document.addEventListener("visibilitychange", change);
    return () => {
      observer.disconnect();
      timeline?.kill();
      window.removeEventListener(motionEvent, change);
      document.removeEventListener("visibilitychange", change);
    };
  }, []);

  return <div className="instrument">
    <div className="instrument-top"><span className="eyebrow muted">Profile instrument</span>{availability && <span className="instrument-status"><i />{availability}</span>}</div>
    <div className="instrument-well">
      <div className="instrument-identity"><span className="instrument-tk">TK</span>{role && <span>{role}</span>}</div>
      <Link href="/play" ref={ring} className="tach-link" aria-label="Play Code & Cruise">
        <Image className="tach-layer" src={publicPath("/art/tachometer-face.svg")} alt="" width={360} height={360} priority unoptimized />
        <Image className="tach-layer tach-needle" ref={needle} src={publicPath("/art/tachometer-needle.svg")} alt="" width={360} height={360} priority unoptimized />
        <Image className="tach-layer" src={publicPath("/art/tachometer-hub.svg")} alt="" width={360} height={360} priority unoptimized />
      </Link>
      <div className="tach-reading"><output ref={readout} aria-live="off" aria-label="Engine speed">1,050</output> RPM</div>
    </div>
    {(primaryFocus || nextFocus) && <div className="instrument-stats">
      {primaryFocus && <div><span>Primary focus</span><strong>{primaryFocus}</strong></div>}
      {nextFocus && <div><span>Next horizon</span><strong>{nextFocus}</strong></div>}
    </div>}
  </div>;
}
