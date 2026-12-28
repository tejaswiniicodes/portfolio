"use client";

import { useState } from "react";
import { PressButton } from "./press-feedback";

const sample = [
  { title: "Groceries & Meals", rupees: 4200, essentials: true },
  { title: "Commute & Transit", rupees: 1850, essentials: true },
  { title: "Books & Courseware", rupees: 2400, essentials: false },
  { title: "Utilities & Internet", rupees: 1200, essentials: false },
];

export default function ExpensePreview() {
  const [essentials, setEssentials] = useState(false);
  return <div className="expense-preview">
    <div className="preview-tools">
      <p className="eyebrow muted">Sample CSV dataset · Monthly categories</p>
      <div role="group" aria-label="Filter sample expenses" className="action-row">
        <PressButton type="button" className="button button-small" aria-pressed={!essentials} onClick={() => setEssentials(false)}>All</PressButton>
        <PressButton type="button" className="button button-small" aria-pressed={essentials} onClick={() => setEssentials(true)}>Essentials</PressButton>
      </div>
    </div>
    <div className="grid-two">{sample.filter(entry => !essentials || entry.essentials).map(entry => (
      <div className="expense-amount" key={entry.title}>
        <span>{entry.title}<strong>₹{entry.rupees.toLocaleString("en-IN")}</strong></span>
        <meter aria-label={entry.title + " sample amount in rupees"} min={0} max={5000} value={entry.rupees} />
      </div>
    ))}</div>
  </div>;
}
