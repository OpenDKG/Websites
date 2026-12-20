import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const opendkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.resolve(opendkgDir, "..", "dist");

function walkHtml(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const pages = walkHtml(distDir).sort().map((file) => {
  const rel = path.relative(distDir, file).split(path.sep).join("/");
  return { rel, html: readFileSync(file, "utf8") };
});

const indexable = pages.filter(({ rel, html }) =>
  rel !== "404.html" &&
  !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html) &&
  !/<meta[^>]+http-equiv="refresh"/i.test(html)
);

const meta = (html, attr, key) => {
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<meta\\s+${attr}="${safeKey}"\\s+content="([^"]*)"`, "i");
  return html.match(re)?.[1] ?? null;
};

test("every indexable page has a unique, well-sized title and meta description", () => {
  const titles = new Map();
  const descriptions = new Map();
  for (const { rel, html } of indexable) {
    const title = html.match(/<title>([^<]*)<\/title>/i)?.[1] || "";
    const desc = meta(html, "name", "description") || "";
    assert.ok(title.length >= 15 && title.length <= 65, `${rel}: title length ${title.length} outside 15-65`);
    assert.ok(desc.length >= 70 && desc.length <= 165, `${rel}: description length ${desc.length} outside 70-165`);
    assert.ok(!titles.has(title), `${rel}: duplicate title (${titles.get(title)})`);
    assert.ok(!descriptions.has(desc), `${rel}: duplicate description (${descriptions.get(desc)})`);
    titles.set(title, rel);
    descriptions.set(desc, rel);
  }
});

test("every indexable page has complete Open Graph and Twitter card metadata", () => {
  for (const { rel, html } of indexable) {
    const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    assert.ok(canonical?.startsWith("https://opendkg.org/"), `${rel}: missing production canonical`);
    assert.match(meta(html, "name", "robots") || "", /index/, `${rel}: missing index robots directive`);
    assert.match(meta(html, "name", "robots") || "", /max-image-preview:large/, `${rel}: missing max-image-preview:large`);

    assert.equal(meta(html, "property", "og:type"), "website", `${rel}: og:type`);
    assert.equal(meta(html, "property", "og:site_name"), "OpenDKG", `${rel}: og:site_name`);
    assert.ok(meta(html, "property", "og:title"), `${rel}: missing og:title`);
    assert.ok(meta(html, "property", "og:description"), `${rel}: missing og:description`);
    assert.equal(meta(html, "property", "og:url"), canonical, `${rel}: og:url must match canonical`);
    assert.equal(meta(html, "property", "og:image:width"), "1200", `${rel}: og:image:width`);
    assert.equal(meta(html, "property", "og:image:height"), "630", `${rel}: og:image:height`);
    assert.ok(meta(html, "property", "og:image:alt"), `${rel}: missing og:image:alt`);

    const ogImage = meta(html, "property", "og:image") || "";
    const imageUrl = new URL(ogImage);
    assert.equal(imageUrl.origin, "https://opendkg.org", `${rel}: og:image must be absolute on opendkg.org`);
    const imagePath = path.join(distDir, imageUrl.pathname.replace(/^\//, ""));
    assert.ok(existsSync(imagePath), `${rel}: og:image file missing from build: ${ogImage}`);

    assert.equal(meta(html, "name", "twitter:card"), "summary_large_image", `${rel}: twitter:card`);
    assert.ok(meta(html, "name", "twitter:title"), `${rel}: missing twitter:title`);
    assert.ok(meta(html, "name", "twitter:description"), `${rel}: missing twitter:description`);
    assert.equal(meta(html, "name", "twitter:image"), ogImage, `${rel}: twitter:image must match og:image`);
    assert.ok(meta(html, "name", "twitter:image:alt"), `${rel}: missing twitter:image:alt`);
  }
});

test("sitemap.xml lists every indexable canonical URL once and no noindex URLs", () => {
  const sitemap = readFileSync(path.join(distDir, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, "sitemap contains duplicate <loc> entries");
  for (const loc of locs) assert.ok(loc.startsWith("https://opendkg.org/"), `unexpected sitemap host: ${loc}`);
  const canonicals = new Set(indexable.map(({ html }) => html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]));
  for (const canonical of canonicals) assert.ok(locs.includes(canonical), `sitemap missing ${canonical}`);
  for (const loc of locs) assert.ok(canonicals.has(loc), `sitemap has non-indexable or stale URL ${loc}`);
});

test("404 page is noindex, robots.txt points to the sitemap, and llms.txt is published", () => {
  const html404 = readFileSync(path.join(distDir, "404.html"), "utf8");
  assert.match(meta(html404, "name", "robots") || "", /noindex/, "404.html must be noindex");
  const robots = readFileSync(path.join(distDir, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap:\s*https:\/\/opendkg\.org\/sitemap\.xml/i);
  const llms = readFileSync(path.join(distDir, "llms.txt"), "utf8");
  assert.match(llms, /^# OpenDKG/m);
  for (const url of ["https://opendkg.org/", "https://opendkg.org/apps/", "https://opendkg.org/dkgswarm/", "https://opendkg.org/sitemap.xml"]) {
    assert.ok(llms.includes(url), `llms.txt missing ${url}`);
  }
});
