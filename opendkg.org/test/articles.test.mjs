import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = process.env.OPENDKG_SITE_DIR
  ? path.resolve(process.env.OPENDKG_SITE_DIR)
  : path.resolve(root, "..", "dist");

const read = (rel) => readFileSync(path.join(distDir, rel), "utf8");

const ARTICLE_ROUTES = [
  { rel: "articles/index.html", url: "https://opendkg.org/articles/", ogType: "website" },
  {
    rel: "articles/multi-agent-verifiable-memory/index.html",
    url: "https://opendkg.org/articles/multi-agent-verifiable-memory/",
    ogType: "article",
  },
  {
    rel: "articles/prompt-rules-not-a-security-boundary/index.html",
    url: "https://opendkg.org/articles/prompt-rules-not-a-security-boundary/",
    ogType: "article",
  },
  {
    rel: "articles/origintrail-dkg-v10-real-adoption-dec-2026/index.html",
    url: "https://opendkg.org/articles/origintrail-dkg-v10-real-adoption-dec-2026/",
    ogType: "article",
  },
  {
    rel: "articles/vector-rag-vs-knowledge-graphs-vs-context-graphs/index.html",
    url: "https://opendkg.org/articles/vector-rag-vs-knowledge-graphs-vs-context-graphs/",
    ogType: "article",
  },
];

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  assert.deepEqual(
    [...sig],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${filePath} is not a valid PNG`,
  );
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

test("all /articles/ pages obey strict CSP, metadata, privacy, and independence requirements", () => {
  const sitemap = read("sitemap.xml");
  const forbiddenLeaks = [
    /[A-Za-z]:\\/,
    /[A-Za-z]:\/Users\//i,
    /Users[\\/]+othub/i,
    /OpenBot[\\/]+Shared/i,
    new RegExp(`\\b${["hand", "book"].join("")}\\b`, "i"),
    /Suggested Hero Visual/i,
    /Ready-to-publish/i,
  ];

  for (const route of ARTICLE_ROUTES) {
    const filePath = path.join(distDir, route.rel);
    assert.ok(existsSync(filePath), `missing ${route.rel}`);
    const html = read(route.rel);

    // Strict CSP compliance
    assert.doesNotMatch(html, /<style\b/i, `${route.rel} contains <style>`);
    assert.doesNotMatch(html, /\sstyle="/i, `${route.rel} contains inline style attribute`);
    const withoutPrivacyJs = html.replace('<script src="/assets/privacy-notice.js" defer></script>', "");
    assert.doesNotMatch(withoutPrivacyJs, /<script\b/i, `${route.rel} contains unexpected <script>`);
    assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr|unpkg\.com/i, `${route.rel} uses external CDN/font`);
    assert.doesNotMatch(html, /http:\/\//i, `${route.rel} contains insecure http://`);

    // Metadata & sitemap
    assert.ok(html.includes(`<link rel="canonical" href="${route.url}">`), `${route.rel} missing canonical`);
    assert.ok(html.includes(`<meta property="og:type" content="${route.ogType}">`), `${route.rel} wrong og:type`);
    assert.ok(html.includes(`<meta property="og:url" content="${route.url}">`), `${route.rel} missing og:url`);
    assert.ok(html.includes('property="og:image" content="https://opendkg.org/assets/og/articles.png"'), `${route.rel} missing og:image`);
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), `${route.rel} missing twitter:card`);
    assert.ok(html.includes('name="twitter:image" content="https://opendkg.org/assets/og/articles.png"'), `${route.rel} missing twitter:image`);
    assert.ok(html.includes('href="/assets/subpages-dark.css"'), `${route.rel} missing subpages-dark.css`);
    assert.ok(html.includes('href="/assets/articles.css"'), `${route.rel} missing articles.css`);
    assert.ok(!html.includes('href="/styles.css"'), `${route.rel} should not reference /styles.css`);
    assert.ok(sitemap.includes(`<loc>${route.url}</loc>`), `sitemap.xml missing ${route.url}`);

    // Explicit independence footer
    assert.match(html, /Independent open-source initiative/i, `${route.rel} missing independence footer`);
    assert.match(html, /not affiliated with OriginTrail/i, `${route.rel} missing OriginTrail disclaimer`);

    // Privacy & leak checks
    for (const pattern of forbiddenLeaks) {
      assert.doesNotMatch(html, pattern, `${route.rel} leaked forbidden pattern ${pattern}`);
    }
  }
});

test("generated OG PNG cards are valid 1200x630 PNGs", () => {
  for (const rel of ["assets/og/dkgswarm.png", "assets/og/articles.png"]) {
    const filePath = path.join(distDir, rel);
    assert.ok(existsSync(filePath), `missing ${rel}`);
    const { width, height } = readPngDimensions(filePath);
    assert.equal(width, 1200, `${rel} width must be 1200`);
    assert.equal(height, 630, `${rel} height must be 630`);
  }
});

test("P0 404 fixes, Sidekick v1.5.8 parity, and LockTier copy updates are present", () => {
  const sidekick = read("sidekick/index.html");
  assert.ok(sidekick.includes('href="https://github.com/OpenDKG/DKG-Sidekick/releases/latest"'));
  assert.ok(sidekick.includes("Download v1.5.8"));
  assert.ok(!sidekick.includes(["a", "51", "50"].join("-")));

  const apps = read("apps/index.html");
  assert.ok(apps.includes("v1.5.8 · GPL-3.0"));
  assert.ok(!apps.includes("v1.2.0 · GPL-3.0"));
  const deadMcpGuardSlug = ["locktier", "mcp", "guard"].join("-");
  assert.ok(!apps.includes(deadMcpGuardSlug));
  assert.ok(apps.includes('href="https://github.com/OpenDKG/LockTier"'));

  const dkgswarm = read("dkgswarm/index.html");
  assert.ok(dkgswarm.includes("LockTier Guard"));
  assert.ok(dkgswarm.includes('href="https://opendkg.org/locktier/"'));
  assert.ok(!dkgswarm.includes("IronShroud Desktop &amp; CLI"));
  assert.ok(!dkgswarm.includes("IronShroud Desktop & CLI"));
  assert.ok(!dkgswarm.includes("https://opendkg.org/ironshroud/"));
});

test("2026-12-24 LockTier v1.3.0 / 110-round / 244-finding / v1.2.0-edge copy is preserved", () => {
  const audit = read("locktier/audit.html");
  const home = read("index.html");
  for (const token of ["v1.3.0", "110", "244", "v1.2.0-edge"]) {
    assert.ok(audit.includes(token), `locktier/audit.html missing ${token}`);
  }
  for (const token of ["v1.3.0", "110", "v1.2.0-edge"]) {
    assert.ok(home.includes(token), `index.html missing ${token}`);
  }
});
