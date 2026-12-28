"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CruiseEngine } from "./engine";
import { createRoadRenderer } from "./road";

export function useCruise() {
  const [engine] = useState(() => new CruiseEngine());
  const [hud, setHud] = useState(() => engine.hud());
  const [canvasSupported, setCanvasSupported] = useState(true);
  const lastHud = useRef(hud);
  const canvas = useRef<HTMLCanvasElement>(null);
  const refresh = useRef<(() => void) | null>(null);

  const publish = useCallback(() => {
    const next = engine.hud();
    const last = lastHud.current;
    if (next.phase === last.phase && next.seconds === last.seconds && next.countdown === last.countdown &&
      next.score === last.score && next.lives === last.lives) return;
    lastHud.current = next;
    setHud(next);
  }, [engine]);

  const act = useCallback((action: (game: CruiseEngine) => void) => {
    if (!refresh.current) return;
    action(engine);
    publish();
    refresh.current();
  }, [engine, publish]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const renderer = createRoadRenderer(element);
    if (!renderer) {
      setCanvasSupported(false);
      return;
    }

    let frame: number | null = null;
    let lastTime: number | null = null;
    let still = false;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

    function stopFrame() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      lastTime = null;
    }

    function renderFrame(time: number) {
      frame = null;
      const elapsed = lastTime === null ? 0 : Math.min(0.25, (time - lastTime) / 1000);
      lastTime = time;
      engine.advance(elapsed);
      publish();
      update();
    }

    const update = () => {
      renderer.draw(engine, still);
      if (engine.active && !document.hidden) {
        if (frame === null) frame = window.requestAnimationFrame(renderFrame);
      } else {
        stopFrame();
      }
    };

    const resize = () => {
      renderer.resize();
      update();
    };

    function readMotion() {
      const choice = document.documentElement.dataset.motion;
      still = choice ? choice === "reduce" : motionPreference.matches;
      update();
    }

    function pause() {
      engine.pause();
      publish();
      update();
    }

    function onVisibilityChange() {
      if (document.hidden) pause();
    }

    refresh.current = update;
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    readMotion();
    window.addEventListener("portfolio-motion", readMotion);
    motionPreference.addEventListener("change", readMotion);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);

    return () => {
      refresh.current = null;
      stopFrame();
      observer.disconnect();
      window.removeEventListener("portfolio-motion", readMotion);
      motionPreference.removeEventListener("change", readMotion);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pause);
    };
  }, [engine, publish]);

  return { act, canvas, canvasSupported, hud };
}
