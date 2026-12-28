"use client";

import { PressButton, PressLink } from "@/components/public/press-feedback";

export default function PublicError({ reset }: { reset: () => void }) {
  return <main id="main-content" className="site-wrap public-section" tabIndex={-1}>
    <h1>Something went wrong.</h1><p role="alert">The page could not be loaded.</p>
    <div className="action-row"><PressButton type="button" className="button button-primary" onClick={reset}>Try Again</PressButton><PressLink href="/" className="button">Back to Home</PressLink></div>
  </main>;
}
