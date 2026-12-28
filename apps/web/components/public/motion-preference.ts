"use client";

import { useSyncExternalStore } from "react";

export const motionQuery = "(prefers-reduced-motion: reduce)";
export const motionEvent = "portfolio-motion";
let temporaryPreference: "reduce" | "full" | undefined;

export function reducedMotion() {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "reduce";
}

function subscribe(callback: () => void) {
  window.addEventListener(motionEvent, callback);
  return () => window.removeEventListener(motionEvent, callback);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, reducedMotion, () => false);
}

export function syncMotion() {
  let override: string | null | undefined = temporaryPreference;
  try { override ??= localStorage.getItem("tk-motion"); } catch {}
  const root = document.documentElement;
  const motion = override === "reduce" || override === "full"
    ? override
    : root.dataset.siteMotion === "reduce" || matchMedia(motionQuery).matches ? "reduce" : "full";
  if (root.dataset.motion === motion) return;
  root.dataset.motion = motion;
  window.dispatchEvent(new Event(motionEvent));
}

export function toggleMotion() {
  temporaryPreference = reducedMotion() ? "full" : "reduce";
  try { localStorage.setItem("tk-motion", temporaryPreference); } catch {}
  syncMotion();
}

export function syncStoredMotion(event: StorageEvent) {
  if (event.key !== "tk-motion") return;
  temporaryPreference = undefined;
  syncMotion();
}
