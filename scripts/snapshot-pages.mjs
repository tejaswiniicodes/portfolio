import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { contentSchemas, idSchema, kindSchema, slugSchema } from "@portfolio/shared";

const api = "http://127.0.0.1:4000/api/v1/public/";
const directory = "pages";

async function published(path) {
  const response = await fetch(api + path, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("The local public API returned HTTP " + response.status);
  return response;
}

async function snapshot() {
  const source = await (await published("portfolio")).json();
  const records = source.records.map(({ kind, slug, data, publishedAt }) => {
    const clean = contentSchemas[kindSchema.parse(kind)].parse(data);
    if (clean.visible === false || !publishedAt || !Number.isFinite(Date.parse(publishedAt))) {
      throw new Error("Expected a visible published record.");
    }
    return { kind, slug: slugSchema.parse(slug), data: clean, publishedAt };
  });
  if (!records.some(record => record.kind === "profile")) throw new Error("No public profile was returned.");

  const assets = {};
  const files = new Map();
  for (const { kind, data } of records) {
    for (const id of [data.assetId, data.socialAssetId, ...(data.screenshotIds ?? [])].filter(Boolean)) {
      const { alt, mime } = source.assets[idSchema.parse(id)];
      if (!["image/webp", "application/pdf"].includes(mime)) throw new Error("Unexpected public media type.");
      if (kind === "resume" && mime !== "application/pdf") throw new Error("Expected a PDF résumé.");
      assets[id] = { alt, mime };
      const extension = mime === "application/pdf" ? ".pdf" : ".webp";
      const name = kind === "resume" ? "resume.pdf" : "media/" + id + extension;
      if (files.has(name)) continue;
      const response = await published(kind === "resume" ? "resume" : "media/" + id);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (response.headers.get("content-type")?.split(";")[0] !== mime || !bytes.length) {
        throw new Error("The public file did not match its published type.");
      }
      files.set(name, bytes);
    }
  }

  // Collect every referenced file before replacing the previous snapshot.
  await mkdir(join(directory, "media"), { recursive: true });
  for (const [name, bytes] of files) await writeFile(join(directory, name), bytes);
  await writeFile(join(directory, "portfolio.json"), JSON.stringify({ records, assets }, null, 2) + "\n");
  console.log("Captured " + records.length + " published records and " + files.size + " public files.");
}

snapshot().catch(() => {
  console.error("Could not export the published portfolio. Check the local API and its public files.");
  process.exitCode = 1;
});
