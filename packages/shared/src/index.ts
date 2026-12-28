import { z } from "zod";

export const kinds = ["profile", "skill", "project", "achievement", "experience", "education", "contact", "settings", "resume"] as const;
export const singletons = ["profile", "contact", "settings", "resume"] as const;
export const collectionKinds = ["skill", "project", "achievement", "experience", "education"] as const;
export const assetPurposes = ["image", "certificate", "resume"] as const;
export const pageKeys = ["home", "about", "skills", "projects", "experience", "education", "btech", "hsc", "ssc", "certifications", "contact", "play"] as const;
export const homeSectionKeys = ["work", "about", "toolkit", "learning", "contact"] as const;
export const slugSchema = z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens.");
export const idSchema = z.uuid();
export const kindSchema = z.enum(kinds);
export const purposeSchema = z.enum(assetPurposes);
export const maxProjectScreenshots = 8;
export const maxProjectMilestones = 40;
export const milestoneCategories = ["Planning", "Design", "Development", "Testing", "Release", "Improvement"] as const;
export const maxDisplayOrder = 10_000;
export const profileFocusDefaults = { primaryFocus: "UI Craft & React", nextFocus: "Full-Stack & AI/ML" } as const;

const short = z.string().trim().max(180).default("");
const copy = z.string().trim().max(5000).default("");
const title = z.string().trim().min(1, "Enter a title.").max(160);
const list = z.array(z.string().trim().min(1).max(240)).max(40).default([]);
const email = z.email().trim().max(254).transform(value => value.toLowerCase());
const url = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(2048)])
  .transform(value => value || undefined).optional();
const art = z.string().regex(/^[a-z0-9-]+\.(webp|png|jpe?g)$/).optional();
const optionalId = z.union([idSchema, z.literal("")]).transform(value => value || undefined).optional();

const calendarDay = z.iso.date();
const milestoneDate = z.string().trim().refine(value => {
  if (!value) return true;
  if (value.startsWith("0000")) return false;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) || calendarDay.safeParse(value).success;
}, "Enter a valid month (YYYY-MM) or day (YYYY-MM-DD), or leave the date blank.").default("");
const milestoneDetail = z.string().trim().max(2000).default("");

export const projectMilestoneSchema = z.strictObject({
  id: idSchema,
  title,
  description: z.string().trim().min(1, "Enter a milestone description.").max(600),
  date: milestoneDate,
  category: z.enum(["", ...milestoneCategories]).default(""),
  challenge: milestoneDetail,
  solution: milestoneDetail,
  outcome: milestoneDetail,
  link: z.string().trim().max(2048).refine(value =>
    !value || (/^https?:\/\/[^/\s]/i.test(value) && !/[\s\\]/.test(value) && url.safeParse(value).success),
  "Enter a complete http:// or https:// address.").default(""),
  linkLabel: short,
}).refine(value => !value.link || value.linkLabel, {
  path: ["linkLabel"], message: "Describe the linked resource.",
}).refine(value => !value.linkLabel || value.link, {
  path: ["link"], message: "Enter a related URL or clear the link label.",
});

export const sectionSchema = z.strictObject({ title, body: copy, items: list });
const sections = z.array(sectionSchema).max(40).default([]);
const collection = z.strictObject({
  title, summary: copy, category: short, organization: short, period: short, status: short,
  result: short, location: short, tags: list, sections, visible: z.boolean().default(true),
  featured: z.boolean().default(false), order: z.number().int().min(0).max(maxDisplayOrder).default(0),
  assetId: optionalId, link: url, secondaryLink: url, preview: z.enum(["expense"]).optional(), art,
});
const credential = collection.extend({ certificationOrder: z.number().int().min(0).max(maxDisplayOrder).optional() });
const pageMetadata = z.strictObject({
  title: z.string().trim().max(100).default(""),
  description: z.string().trim().max(220).default(""),
});
const homeSections = z.array(z.strictObject({ key: z.enum(homeSectionKeys), visible: z.boolean() }))
  .max(homeSectionKeys.length)
  .refine(entries => new Set(entries.map(entry => entry.key)).size === entries.length, "Each section can appear once.")
  .default(homeSectionKeys.map(key => ({ key, visible: true })));

export const contentSchemas = {
  profile: z.strictObject({
    title, eyebrow: short, role: short, location: short, intro: copy, hero: copy, biography: copy,
    interests: list, sections, availability: short, assetId: optionalId, art,
    primaryFocus: z.string().trim().max(180).default(profileFocusDefaults.primaryFocus),
    nextFocus: z.string().trim().max(180).default(profileFocusDefaults.nextFocus),
  }),
  skill: collection,
  project: collection.extend({
    screenshotIds: z.array(idSchema).max(maxProjectScreenshots)
      .refine(ids => new Set(ids).size === ids.length, "Each screenshot can appear once.").default([]),
    timeline: z.array(projectMilestoneSchema).max(maxProjectMilestones)
      .refine(items => new Set(items.map(item => item.id.toLowerCase())).size === items.length,
        "Each milestone must have a unique ID.").default([]),
  }),
  achievement: credential,
  experience: credential,
  education: collection,
  contact: z.strictObject({
    title, summary: copy, email,
    phone: z.string().trim().max(40).regex(/^[+\d() .-]*$/, "Enter a phone number.").default(""),
    location: short, availability: short, github: url, linkedin: url,
    footerSubtitle: short, footerNote: z.string().trim().max(360).default(""),
  }),
  settings: z.strictObject({
    metaTitle: z.string().trim().max(100).default(""),
    metaDescription: z.string().trim().max(220).default(""),
    socialAssetId: optionalId,
    accent: z.enum(["blue", "silver"]).default("blue"),
    motion: z.enum(["system", "reduce"]).default("system"),
    homeSections,
    pages: z.partialRecord(z.enum(pageKeys), pageMetadata).default({}),
  }),
  resume: z.strictObject({ title, assetId: idSchema }),
};

export const loginSchema = z.strictObject({ email, password: z.string().min(1, "Enter your password.").max(256) });
export const contactMessageSchema = z.strictObject({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email,
  subject: z.string().trim().min(3, "Enter a subject.").max(140),
  message: z.string().trim().min(10, "Enter at least 10 characters.").max(3000),
  website: z.string().max(500).optional(),
});
export const contentCreateSchema = z.strictObject({ kind: kindSchema, slug: slugSchema, data: z.unknown() });
export const contentUpdateSchema = z.strictObject({ version: z.number().int().positive(), data: z.unknown() });
export const contentActionSchema = z.strictObject({
  version: z.number().int().positive(),
  action: z.enum(["publish", "unpublish", "archive", "restore", "restore-revision"]),
  revisionId: idSchema.optional(),
});
export const altSchema = z.string().trim().max(280);
export const inboxUpdateSchema = z.strictObject({ read: z.boolean().optional(), archived: z.boolean().optional() })
  .refine(value => value.read !== undefined || value.archived !== undefined, "Choose an inbox action.");

export type ContentKind = typeof kinds[number];
export type CollectionKind = typeof collectionKinds[number];
export type AssetPurpose = typeof assetPurposes[number];
export type PageKey = typeof pageKeys[number];
export type Section = z.output<typeof sectionSchema>;
export type ProjectMilestone = z.output<typeof projectMilestoneSchema>;
export type ContentData = { [K in ContentKind]: z.output<(typeof contentSchemas)[K]> };
export type ContentRecord = {
  [K in ContentKind]: {
    id: string; kind: K; slug: string; draft: ContentData[K]; published: ContentData[K] | null;
    version: number; createdAt: string; updatedAt: string; publishedAt: string | null;
    archivedAt: string | null;
  };
}[ContentKind];

export type ContentState = "published" | "pending" | "draft" | "archived";
export type ContentVisibility = "unpublished" | "hidden" | "visible";

function orderedContent(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(orderedContent);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, orderedContent(entry)]));
  }
  return value;
}

export function sameContentValue(left: unknown, right: unknown) {
  return JSON.stringify(orderedContent(left)) === JSON.stringify(orderedContent(right));
}

export function recordState(record: Pick<ContentRecord, "draft" | "published" | "archivedAt">): ContentState {
  if (record.archivedAt) return "archived";
  if (!record.published) return "draft";
  return sameContentValue(record.draft, record.published) ? "published" : "pending";
}

export function publishedVisibility(record: Pick<ContentRecord, "published" | "publishedAt" | "archivedAt">): ContentVisibility {
  if (!record.published || !record.publishedAt || record.archivedAt) return "unpublished";
  return "visible" in record.published && !record.published.visible ? "hidden" : "visible";
}

export type OwnerOverviewSummary = {
  counts: { draft: number; pending: number; hidden: number; unread: number };
  recent: { id: string; kind: ContentKind; title: string | null; state: ContentState; visibility: ContentVisibility; updatedAt: string }[];
  resumeId: string | null;
};

export type PublishedRecord = {
  [K in ContentKind]: { kind: K; slug: string; data: ContentData[K]; publishedAt: string };
}[ContentKind];
export type PublishedPortfolio = {
  records: PublishedRecord[];
  assets: Record<string, { alt: string; mime: string }>;
};
export type AssetSummary = {
  id: string; purpose: AssetPurpose; name: string; mime: string; bytes: number;
  alt: string; createdAt: string; published: boolean;
};
export type AssetUsageReference = { contentId: string; kind: ContentKind; title: string | null } & (
  { type: "draft" } | { type: "published"; publicFile: boolean } | { type: "revision"; revisionId: string; version: number }
);
export type InboxMessage = {
  id: string; name: string; email: string; subject: string; message: string;
  createdAt: string; readAt: string | null; archivedAt: string | null;
};
export type Revision = {
  id: string; version: number; action: string; data: unknown; createdAt: string;
};

export const orderScopes = ["projects", "skills", "achievements", "certifications"] as const;
export const orderScopeSchema = z.enum(orderScopes);
export type OrderScope = typeof orderScopes[number];
export type OrderKind = "project" | "skill" | "achievement" | "experience";
export const orderScopeKinds: Record<OrderScope, readonly OrderKind[]> = {
  projects: ["project"], skills: ["skill"], achievements: ["achievement"], certifications: ["achievement", "experience"],
};
export const orderField = (scope: OrderScope) => scope === "certifications" ? "certificationOrder" : "order";
export const orderInputSchema = z.strictObject({
  entries: z.array(z.strictObject({ id: idSchema, version: z.number().int().positive() })).max(maxDisplayOrder + 1)
    .refine(entries => new Set(entries.map(entry => entry.id)).size === entries.length, "Each entry must appear once."),
});
type OrderValues = { order: number; certificationOrder?: number };
type SlugOrder = OrderValues & { slug: string };
type CredentialOrder = SlugOrder & { kind: "achievement" | "experience" };
const certificationDefaults = ["ibm-java", "google-cloud-labs", "quantum-technology-workshop", "sheryians-full-stack", "ai-ml-honors", "smart-india-hackathon"];

export function compareDisplayOrder(a: SlugOrder, b: SlugOrder) {
  return a.order - b.order || a.slug.localeCompare(b.slug);
}

function certificationPosition(entry: SlugOrder) {
  const index = certificationDefaults.indexOf(entry.slug);
  return entry.certificationOrder ?? (index < 0 ? 100 + entry.order : (index + 1) * 10);
}

export function compareLearningOrder(a: CredentialOrder, b: CredentialOrder) {
  return a.order - b.order || Number(a.kind === "achievement") - Number(b.kind === "achievement") || a.slug.localeCompare(b.slug);
}

export function compareCertificationOrder(a: CredentialOrder, b: CredentialOrder) {
  return certificationPosition(a) - certificationPosition(b) || compareLearningOrder(a, b);
}

export type OrderEntry = {
  id: string; slug: string; kind: OrderKind; title: string; version: number; state: ContentState; visibility: ContentVisibility;
  draft: OrderValues & { category: string; visible: boolean; featured: boolean };
  published: (OrderValues & { title: string }) | null;
};
export type CollectionOrdering = {
  scope: OrderScope; entries: OrderEntry[]; publicOrder: string[];
  release: { id: string; title: string; currentPosition: number; nextPosition: number; writesOrder: boolean }[];
};
export type OrderMutationResult = { ordering: CollectionOrdering; changedIds: string[] };
