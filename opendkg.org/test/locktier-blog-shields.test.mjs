import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const opendkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(opendkgDir, "..");
const distDir = process.env.OPENDKG_SITE_DIR
  ? path.resolve(process.env.OPENDKG_SITE_DIR)
  : path.join(repoRoot, "dist");

const read = (rel) => readFileSync(path.join(distDir, rel), "utf8");

const NEW_PAGES = {
  "locktier/blog/index.html": "https://opendkg.org/locktier/blog/",
  "locktier/blog/ai-coding-agents-dns-telemetry-methodology.html":
    "https://opendkg.org/locktier/blog/ai-coding-agents-dns-telemetry-methodology",
  "locktier/blog/rust-cpu-onnx-zero-gpu-agent-guard.html":
    "https://opendkg.org/locktier/blog/rust-cpu-onnx-zero-gpu-agent-guard",
  "locktier/blog/hybrid-pqc-mldsa65-eu-ai-act.html":
    "https://opendkg.org/locktier/blog/hybrid-pqc-mldsa65-eu-ai-act",
  "locktier/shields.html": "https://opendkg.org/locktier/shields",
  "locktier/web3.html": "https://opendkg.org/locktier/web3.html",
};

function existsExactCase(baseDir, relPath) {
  const segments = relPath.split("/").filter(Boolean);
  let cur = baseDir;
  for (const seg of segments) {
    let entries;
    try {
      entries = readdirSync(cur);
    } catch {
      return false;
    }
    if (!entries.includes(seg)) return false;
    cur = path.join(cur, seg);
  }
  return true;
}

function collectIds(html) {
  const ids = new Set();
  const re = /\b(?:id|name)\s*=\s*"([^"]+)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) ids.add(m[1]);
  return ids;
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&mdash;/g, "—")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&rarr;/g, "→")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveTarget(fromFile, raw) {
  const hashIndex = raw.indexOf("#");
  const hash = hashIndex === -1 ? "" : raw.slice(hashIndex + 1);
  const noHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
  const qIndex = noHash.indexOf("?");
  const noQuery = qIndex === -1 ? noHash : noHash.slice(0, qIndex);
  const target = decodeURIComponent(noQuery);
  if (!target) return { file: fromFile, hash };

  let file;
  if (target.startsWith("/")) {
    file = path.join(distDir, target.replace(/^\/+/, ""));
  } else {
    file = path.resolve(path.dirname(fromFile), target);
  }

  if (target.endsWith("/")) {
    file = path.join(file, "index.html");
  } else {
    const relFromRoot = path.relative(distDir, file).split(path.sep).join("/");
    if (!relFromRoot.startsWith("..") && existsExactCase(distDir, relFromRoot) && statSync(file).isDirectory()) {
      file = path.join(file, "index.html");
    } else if (!existsExactCase(distDir, relFromRoot) && !path.extname(file)) {
      const htmlRel = `${relFromRoot}.html`;
      if (existsExactCase(distDir, htmlRel)) file = path.join(distDir, htmlRel);
    }
  }
  return { file, hash };
}

test("LockTier blog hub, articles, shields page, web3 page, and domain-mode assets exist after build", () => {
  for (const rel of [
    ...Object.keys(NEW_PAGES),
    "locktier/assets/domain-mode.js",
    "locktier/assets/domain-mode.css",
    "locktier/assets/blog.css",
  ]) {
    assert.ok(
      existsSync(path.join(distDir, rel)),
      `missing built file dist/${rel} (run node scripts/build.mjs)`,
    );
  }
});

test("new LockTier pages have valid canonicals, LockTier titles, unique metadata, and strict-CSP-safe markup", () => {
  const titles = new Set();
  const canonicals = new Set();
  const descriptions = new Set();

  for (const [rel, expectedCanonical] of Object.entries(NEW_PAGES)) {
    const html = read(rel);
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
    assert.ok(title.length > 0, `${rel} missing title`);
    assert.match(title, /LockTier/, `${rel} title must contain LockTier`);
    assert.ok(!titles.has(title), `${rel} duplicates title from another page`);
    titles.add(title);

    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i)?.[1] || "";
    assert.equal(canonical, expectedCanonical, `${rel} canonical mismatch`);
    assert.ok(!canonicals.has(canonical), `${rel} duplicates canonical`);
    canonicals.add(canonical);

    const description = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i)?.[1] || "";
    assert.ok(description.length > 0, `${rel} missing meta description`);
    assert.ok(!descriptions.has(description), `${rel} duplicates meta description`);
    descriptions.add(description);

    assert.match(html, /<html[^>]*\blang="en"/i, `${rel} missing html lang`);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, `${rel} must have exactly one h1`);
    assert.match(html, /<main[^>]*\sid="main"/i, `${rel} missing main id="main"`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `${rel} contains an inline script`);
    assert.doesNotMatch(html, /\sstyle="/i, `${rel} contains an inline style attribute`);
    assert.doesNotMatch(html, /https?:\/\/fonts\.(?:googleapis|gstatic)\.com/i, `${rel} uses external Google fonts`);
  }
});

test("every local link, asset, and anchor in the new LockTier pages resolves with exact case", () => {
  for (const rel of Object.keys(NEW_PAGES)) {
    const pageFile = path.join(distDir, rel);
    const html = read(rel);
    const attrRe = /\b(?:href|src)\s*=\s*"([^"]+)"/gi;
    let m;
    while ((m = attrRe.exec(html)) !== null) {
      const raw = m[1].trim();
      if (!raw) continue;
      if (/^(?:https?:|mailto:|tel:|data:)/i.test(raw)) continue;

      if (raw.startsWith("#")) {
        const id = raw.slice(1);
        assert.ok(collectIds(html).has(id), `${rel}: missing same-page anchor #${id}`);
        continue;
      }

      const { file, hash } = resolveTarget(pageFile, raw);
      const relFromRoot = path.relative(distDir, file).split(path.sep).join("/");
      assert.ok(
        relFromRoot && !relFromRoot.startsWith("..") && existsExactCase(distDir, relFromRoot),
        `${rel}: broken or case-mismatched link ${raw}`,
      );
      assert.ok(statSync(file).isFile(), `${rel}: link target is not a file (${raw})`);
      if (hash) {
        const targetHtml = readFileSync(file, "utf8");
        assert.ok(
          collectIds(targetHtml).has(hash),
          `${rel}: missing anchor #${hash} in ${relFromRoot}`,
        );
      }
    }
  }
});

test("new LockTier pages make zero forbidden or fabricated audit and certification claims", () => {
  const forbidden = [
    /independently audited/i,
    /\bSOC\s*2\b[^.]{0,30}\bcertified\b/i,
    /\bISO\s*27001\b[^.]{0,30}\bcertified\b/i,
    /externally audited/i,
    /third[- ]party audited/i,
    /independent(?:ly)? (?:security )?audit(?:ed)? (?:completed|passed|signed off)/i,
  ];
  for (const rel of Object.keys(NEW_PAGES)) {
    const raw = read(rel);
    const text = visibleText(raw);
    for (const pattern of forbidden) {
      assert.doesNotMatch(text, pattern, `${rel}: forbidden audit/certification claim (${pattern})`);
    }
    assert.doesNotMatch(raw, /SOC\s*2\s+certified/i, `${rel}: raw SOC 2 certified claim`);
  }
});

function runDomainMode({ hostname, search = "" }) {
  const source = read("locktier/assets/domain-mode.js");
  const attrs = new Map();
  const root = {
    setAttribute(key, value) {
      attrs.set(key, String(value));
    },
    removeAttribute(key) {
      attrs.delete(key);
    },
    getAttribute(key) {
      return attrs.has(key) ? attrs.get(key) : null;
    },
  };
  vm.runInNewContext(
    source,
    {
      window: { location: { hostname, search } },
      document: { documentElement: root },
    },
    { filename: "domain-mode.js" },
  );
  return attrs;
}

test("domain-mode.js isolates standalone cybersecurity domains and preserves opendkg.org navigation", () => {
  for (const host of [
    "locktier.dev",
    "www.locktier.dev",
    "locktier.security",
    "www.locktier.security",
    "LOCKTIER.DEV.",
  ]) {
    assert.equal(
      runDomainMode({ hostname: host }).get("data-locktier-domain"),
      "standalone",
      `${host} should activate standalone mode`,
    );
  }

  assert.equal(
    runDomainMode({ hostname: "opendkg.org", search: "?standalone=1" }).get("data-locktier-domain"),
    "standalone",
    "?standalone=1 should activate standalone mode",
  );
  assert.equal(
    runDomainMode({ hostname: "opendkg.org", search: "?x=1&standalone=1&y=2" }).get("data-locktier-domain"),
    "standalone",
    "?standalone=1 among other params should activate standalone mode",
  );
  assert.equal(
    runDomainMode({ hostname: "opendkg.org" }).get("data-locktier-domain"),
    undefined,
    "opendkg.org without standalone flag must not set standalone mode",
  );
  assert.equal(
    runDomainMode({ hostname: "opendkg.org", search: "?standalone=0" }).get("data-locktier-domain"),
    undefined,
    "?standalone=0 must not activate standalone mode",
  );

  const css = read("locktier/assets/domain-mode.css");
  assert.match(css, /html\[data-locktier-domain="standalone"\]\s+\.nav-donate/);
  assert.match(css, /html\[data-locktier-domain="standalone"\]\s+\[data-crypto-halo\]/);
  assert.match(css, /display\s*:\s*none\s*!important/);

  for (const rel of Object.keys(NEW_PAGES)) {
    const html = read(rel);
    assert.match(html, /domain-mode\.js/, `${rel} missing domain-mode.js`);
    assert.match(html, /domain-mode\.css/, `${rel} missing domain-mode.css`);
  }
});

test("Article 01 publishes the reproducible protocol, 12-harness matrix, and pending v1.5.8 dataset status", () => {
  const rel = "locktier/blog/ai-coding-agents-dns-telemetry-methodology.html";
  const html = read(rel);
  const text = visibleText(html);

  assert.ok(
    text.includes("Reproducible capture protocol live · Raw CSV/JSON dataset publishing with v1.5.8"),
    "Article 01 missing exact pending-v1.5.8 status banner",
  );

  const harnesses = [
    "Claude Code",
    "Cursor",
    "Codex",
    "OpenCode / OpenChamber",
    "Windsurf / Devin Desktop",
    "Copilot CLI",
    "Gemini CLI",
    "Cline",
    "Antigravity",
    "ZCode",
    "DeepSeek",
    "T3 Code",
  ];
  for (const harness of harnesses) {
    assert.ok(text.includes(harness), `Article 01 matrix missing harness: ${harness}`);
  }

  for (const needle of [
    "12-harness",
    "581k+",
    "328,900+",
    "~394 KB",
    "127.0.0.1:53",
    "DoH",
    "DoT",
    "zero-MITM",
    "locktier.dns-audit-receipt.v1",
    "v1.5.8",
  ]) {
    assert.ok(text.includes(needle), `Article 01 missing required grounding: ${needle}`);
  }
  assert.match(text, /No fabricated numbers/i, "Article 01 should state the no-fabricated-numbers rule");
  assert.match(text, /no DNS telemetry totals, no request counts, and no benchmark table/i);
});

test("Article 02 grounds local CPU INT8 ONNX inference and the OFF-by-default Edge Judge opt-in", () => {
  const rel = "locktier/blog/rust-cpu-onnx-zero-gpu-agent-guard.html";
  const text = visibleText(read(rel));

  for (const needle of [
    "locktier-neurald",
    "~6.2 MB",
    "INT8",
    "ONNX",
    "CPU",
    "Layer 13",
    "12 supported AI coding harnesses",
    "OFF by default",
    "1-click opt-in",
    "GPL-3.0-or-later",
    "M3VC FZE",
    "22 internal hardening phases",
    "118+ internal",
    "third-party audit is planned",
    "no cloud prompt",
    "no GPU",
  ]) {
    assert.ok(text.includes(needle), `Article 02 missing required grounding: ${needle}`);
  }
});

test("Article 03 separates the Chrome P-256 CA cutoff from the planned ML-DSA-65 TUF roadmap and states CRA posture", () => {
  const rel = "locktier/blog/hybrid-pqc-mldsa65-eu-ai-act.html";
  const html = read(rel);
  const text = visibleText(html);

  for (const needle of [
    "ML-DSA-65",
    "NIST FIPS 204",
    "ECDSA P-256",
    "March 15, 2027",
    "Chrome Root Store",
    "TUF manifest",
    "EU CRA",
    "Article 24",
    "zero-telemetry",
    "sub-processor",
    "M3VC FZE",
    "not shipped in v1.5.7",
    "third-party audit is planned",
  ]) {
    assert.ok(text.includes(needle), `Article 03 missing required grounding: ${needle}`);
  }

  assert.match(text, /planned \/ in progress/i, "Article 03 must mark hybrid ML-DSA-65 as planned / in progress");
  assert.doesNotMatch(
    text,
    /shipped in v1\.5\.7[^.]{0,80}ML-DSA-65/i,
    "Article 03 must not claim hybrid ML-DSA-65 is shipped in v1.5.7",
  );
  assert.match(html, /blog-status-banner/, "Article 03 should show a roadmap status banner");
});

test("blog index, shields contributor track, and web3 isolation page carry required links and content", () => {
  const blog = read("locktier/blog/index.html");
  const blogText = visibleText(blog);
  for (const slug of [
    "ai-coding-agents-dns-telemetry-methodology",
    "rust-cpu-onnx-zero-gpu-agent-guard",
    "hybrid-pqc-mldsa65-eu-ai-act",
  ]) {
    assert.ok(
      blog.includes(`/locktier/blog/${slug}`),
      `blog index missing link to ${slug}`,
    );
  }
  assert.match(blogText, /reproducib/i, "blog index missing reproducibility commitment");
  assert.match(blogText, /methodology commitment/i, "blog index missing methodology commitment");
  assert.ok(blog.includes('href="/locktier/shields.html"'), "blog index missing shields link");
  assert.ok(blog.includes('href="/locktier/web3.html"'), "blog index missing web3 isolation link");

  const shields = read("locktier/shields.html");
  const shieldsText = visibleText(shields);
  for (const needle of [
    "CC0-1.0",
    "negative-test CI gate",
    "581k+",
    "328,900+",
    "~394 KB",
    "shields-manifest.json",
    "locktierguard.runtime_shields.v1",
    "https://github.com/OpenDKG/LockTier",
    "https://github.com/OpenDKG/LockTier/blob/main/CONTRIBUTING.md",
  ]) {
    assert.ok(
      shields.includes(needle) || shieldsText.includes(needle),
      `shields page missing required reference: ${needle}`,
    );
  }
  assert.ok(shields.includes('href="/locktier/blog/"'), "shields page must link /locktier/blog/");
  assert.ok(shields.includes('href="/locktier/web3.html"'), "shields page must link /locktier/web3.html");

  const web3 = read("locktier/web3.html");
  const web3Text = visibleText(web3).toLowerCase();
  for (const needle of [
    "zero crypto wallet",
    "zero token",
    "zero blockchain",
    "origintrail dkg",
    "blackbox",
    "thin-relay",
    "full install",
    "toggle",
  ]) {
    assert.ok(web3Text.includes(needle), `web3 isolation page missing: ${needle}`);
  }
  assert.ok(web3.includes('href="/locktier/blog/"'), "web3 page must link /locktier/blog/");
  assert.ok(web3.includes('href="/locktier/shields.html"'), "web3 page must link /locktier/shields.html");
});

test("existing LockTier pages expose minimal navigation links to research and shields", () => {
  for (const rel of ["locktier/index.html", "locktier/guides/index.html"]) {
    const html = read(rel);
    assert.ok(html.includes('href="/locktier/blog/"'), `${rel} missing Research link`);
    assert.ok(html.includes('href="/locktier/shields.html"'), `${rel} missing Shields link`);
  }
});

test("sitemap.xml lists the new research, shields, and web3 routes", () => {
  const sitemap = read("sitemap.xml");
  for (const loc of [
    "https://opendkg.org/locktier/blog/",
    "https://opendkg.org/locktier/blog/ai-coding-agents-dns-telemetry-methodology",
    "https://opendkg.org/locktier/blog/rust-cpu-onnx-zero-gpu-agent-guard",
    "https://opendkg.org/locktier/blog/hybrid-pqc-mldsa65-eu-ai-act",
    "https://opendkg.org/locktier/shields",
    "https://opendkg.org/locktier/web3",
  ]) {
    assert.ok(sitemap.includes(`<loc>${loc}</loc>`), `sitemap.xml missing ${loc}`);
  }
});
