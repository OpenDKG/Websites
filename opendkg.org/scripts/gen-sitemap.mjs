#!/usr/bin/env node
/**
 * Regenerates opendkg.org/public/sitemap.xml from the built page sources.
 * - Uses each indexable page's canonical URL (must be https://opendkg.org/...).
 * - Excludes 404 pages and any page marked <meta name="robots" content="noindex...">.
 * - Deduplicates entries and sets <lastmod> from the file's last git commit
 *   (or today's UTC date when the file has uncommitted changes).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const opendkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(opendkgDir, "..");
const outFile = path.join(opendkgDir, "public", "sitemap.xml");

const SITE_SOURCES = [
  path.join(opendkgDir, "public"),
  path.join(repoRoot, "ironshroud"),
  path.join(repoRoot, "Desktop"),
  path.join(repoRoot, "Graph"),
  path.join(repoRoot, "VerityTrail"),
  path.join(repoRoot, "Sidekick"),
  path.join(repoRoot, "DKGSwarm"),
  path.join(repoRoot, "Verifier"),
  path.join(repoRoot, "Membridge"),
  path.join(repoRoot, "n8n"),
  path.join(repoRoot, "McpGuard"),
  path.join(repoRoot, "Recant"),
];

function walkHtml(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === ".git" || ent.name === "node_modules") continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, out);
    else if (ent.isFile() && ent.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const today = new Date().toISOString().slice(0, 10);

function gitLastmod(file) {
  try {
    const rel = path.relative(repoRoot, file).split(path.sep).join("/");
    const dirty = execFileSync("git", ["status", "--porcelain", "--", rel], { cwd: repoRoot, encoding: "utf8" }).trim();
    if (dirty) return today;
    const date = execFileSync("git", ["log", "-1", "--format=%cs", "--", rel], { cwd: repoRoot, encoding: "utf8" }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
  } catch {
    return today;
  }
}

const entries = new Map();
for (const srcDir of SITE_SOURCES) {
  if (!existsSync(srcDir)) continue;
  for (const file of walkHtml(srcDir)) {
    if (path.basename(file) === "404.html") continue;
    const html = readFileSync(file, "utf8");
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) continue;
    const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    if (!canonical || !canonical.startsWith("https://opendkg.org/")) {
      throw new Error(`Missing or non-production canonical in ${path.relative(repoRoot, file)}`);
    }
    if (entries.has(canonical)) {
      throw new Error(`Duplicate canonical ${canonical} (${path.relative(repoRoot, file)})`);
    }
    entries.set(canonical, gitLastmod(file));
  }
}

const urls = [...entries.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([loc, lastmod]) => `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`)
  .join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
writeFileSync(outFile, xml, "utf8");
console.log(`Wrote ${entries.size} unique URLs to ${path.relative(repoRoot, outFile)}`);
