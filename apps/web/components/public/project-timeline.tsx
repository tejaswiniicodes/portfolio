import type { ProjectMilestone } from "@portfolio/shared";
import { ArrowUpRight } from "lucide-react";
import { CopyParagraphs, ExternalLink } from "./ui";

const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function MilestoneDate({ date }: { date: string }) {
  if (!date) return <span>Undated</span>;
  const monthOnly = date.length === 7;
  const calendarDate = new Date((monthOnly ? date + "-01" : date) + "T00:00:00Z");
  return <time dateTime={date}>{(monthOnly ? monthFormat : dayFormat).format(calendarDate)}</time>;
}

function Milestone({ item }: { item: ProjectMilestone }) {
  const details = [
    ["Decision or challenge", item.challenge],
    ["Solution or approach", item.solution],
    ["Outcome or lesson", item.outcome],
  ].filter(([, text]) => text);
  return (
    <li>
      <div className="milestone-meta">
        <MilestoneDate date={item.date} />
        {item.category && <span>{item.category}</span>}
      </div>
      <h4>{item.title}</h4>
      <CopyParagraphs text={item.description} />
      {details.length > 0 && (
        <details className="entry-details">
          <summary>More details<span className="sr-only"> for {item.title}</span></summary>
          <dl>
            {details.map(([label, text]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd><CopyParagraphs text={text} /></dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {item.link && (
        <ExternalLink href={item.link} className="plain-link">
          {item.linkLabel} <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </ExternalLink>
      )}
    </li>
  );
}

export function ProjectTimeline({ milestones }: { milestones: ProjectMilestone[] }) {
  if (!milestones.length) return null;
  return (
    <section className="case-section project-timeline" aria-labelledby="project-timeline-heading">
      <h3 id="project-timeline-heading">Development Timeline</h3>
      <ol role="list">
        {milestones.map(item => <Milestone key={item.id} item={item} />)}
      </ol>
    </section>
  );
}
