import { spawnSync } from "node:child_process";
import { appendFile, cp, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { idSchema, kindSchema, contentSchemas } from "@portfolio/shared";

const root = fileURLToPath(new URL("../", import.meta.url));
const web = join(root, "apps/web");
const source = join(root, "pages");
const isVercel = process.env.VERCEL === "1";
const basePath = isVercel ? "" : (process.env.PAGES_BASE_PATH ?? "/portfolio").replace(/\/$/, "");
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
if (isVercel && !vercelHost) throw new Error("Enable Vercel system variables to generate the public site URLs.");
const origin = new URL(isVercel ? "https://" + vercelHost : process.env.PAGES_ORIGIN ?? "https://tejaswiniicodes.github.io").origin;

// The server project also contains dynamic, authenticated routes. Build a separate
// Next.js project with only the public route group and its existing components.
const publicSources = [
  "app/(site)", "app/layout.tsx", "app/globals.css", "app/not-found.tsx", "app/icon.svg",
  "app/robots.ts", "app/sitemap.ts", "components/public", "components/game", "lib",
  "public/art", "postcss.config.mjs", "tsconfig.json",
];

async function copyPublishedContent(project) {
  const snapshot = JSON.parse(await readFile(join(source, "portfolio.json"), "utf8"));
  const files = new Set();
  for (const record of snapshot.records) {
    const data = contentSchemas[kindSchema.parse(record.kind)].parse(record.data);
    if (data.visible === false) throw new Error("The export contains hidden content.");
    for (const id of [data.assetId, data.socialAssetId, ...(data.screenshotIds ?? [])].filter(Boolean)) {
      const { mime } = snapshot.assets[idSchema.parse(id)];
      const extension = mime === "application/pdf" ? ".pdf" : ".webp";
      files.add(record.kind === "resume" ? "resume.pdf" : "media/" + id + extension);
    }
  }
  await cp(join(source, "portfolio.json"), join(project, "portfolio.json"));
  for (const file of files) await cp(join(source, file), join(project, "public", file));
}

async function normalizeSegmentPaths(output) {
  // Next's router requests dot-separated segment filenames. Windows exports
  // those segments as nested folders, while Linux already uses the right names.
  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".txt")) continue;
    const source = join(entry.parentPath, entry.name);
    const parts = relative(output, source).split(sep);
    const start = parts.findIndex(part => part.startsWith("__next."));
    if (start < 0 || start === parts.length - 1) continue;
    const destination = join(output, ...parts.slice(0, start), parts.slice(start).join("."));
    await rename(source, destination);
  }
}

async function build() {
  if (basePath && !/^\/[a-zA-Z0-9._-]+$/.test(basePath)) throw new Error("Invalid GitHub Pages base path.");
  await mkdir(join(root, ".local"), { recursive: true });
  const local = await realpath(join(root, ".local"));
  if (dirname(local) !== resolve(root)) throw new Error("The build directory must be inside the project.");
  const project = await mkdtemp(join(local, "pages-build-"));
  const output = join(root, "out");
  try {
    for (const path of publicSources) {
      await cp(join(web, path), join(project, path), { recursive: true, filter: file => !/\.test\.tsx?$/.test(file) });
    }
    // Next requires explicit static metadata routes for an export. The live CMS
    // keeps its on-demand sitemap in the original source tree.
    for (const route of ["robots", "sitemap"]) {
      await appendFile(join(project, "app", route + ".ts"), '\nexport const dynamic = "force-static";\n');
    }
    await cp(join(root, "scripts/pages-next.config.mjs"), join(project, "next.config.mjs"));
    await copyPublishedContent(project);
    const next = spawnSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build"], {
      cwd: project, stdio: "inherit", windowsHide: true,
      env: { ...process.env, NEXT_PUBLIC_PAGES_BASE_PATH: basePath, PUBLIC_SITE_URL: origin, NEXT_TELEMETRY_DISABLED: "1" },
    });
    if (next.error) throw next.error;
    if (next.status !== 0) throw new Error("Next.js static export failed.");

    const built = join(project, "out");
    await normalizeSegmentPaths(built);
    await writeFile(join(built, ".nojekyll"), "");
    for (const file of ["index.html", "404.html", "projects/index.html", "play/index.html", "sitemap.xml"]) {
      await stat(join(built, file));
    }
    const previous = join(project, "previous");
    const exists = await stat(output).then(() => true, error => {
      if (error.code !== "ENOENT") throw error;
      return false;
    });
    if (exists) {
      if (await realpath(output) !== output) throw new Error("Unexpected output directory.");
      await stat(join(output, ".nojekyll"));
      await rename(output, previous);
    }
    try {
      await rename(built, output);
    } catch (error) {
      if (exists) await rename(previous, output);
      throw error;
    }
    console.log("Built the public portfolio in out/ for " + origin + basePath + "/");
  } finally {
    if (dirname(project) === local) await rm(project, { recursive: true, force: true });
  }
}

await build();
