"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useReducedMotion } from "./motion-preference";

const AnimatedLink = motion.create(Link);
const feedback = {
  whileHover: { y: -1 },
  whileTap: { y: 0, scale: .98 },
  transition: { duration: .16, ease: "easeOut" as const },
};

export function PressButton(props: ComponentProps<typeof motion.button>) {
  const reduced = useReducedMotion();
  return <motion.button data-press-motion {...(reduced || props.disabled ? undefined : feedback)} {...props} />;
}

export function PressAnchor(props: ComponentProps<typeof motion.a>) {
  const reduced = useReducedMotion();
  return <motion.a data-press-motion {...(reduced ? undefined : feedback)} {...props} />;
}

export function PressLink(props: ComponentProps<typeof AnimatedLink>) {
  const reduced = useReducedMotion();
  return <AnimatedLink data-press-motion {...(reduced ? undefined : feedback)} {...props} />;
}
