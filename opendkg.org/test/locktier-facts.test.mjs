import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const opendkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(opendkgDir, "..");
const distDir = process.env.OPENDKG_SITE_DIR
  ? path.resolve(process.env.OPENDKG_SITE_DIR)
  : path.join(repoRoot, "dist");
const sourceLocktierDir = path.join(repoRoot, "locktier");
const built = existsSync(path.join(distDir, "locktier", "index.html"));
const locktierDir = built ? path.join(distDir, "locktier") : sourceLocktierDir;
const publicDir = built ? distDir : path.join(opendkgDir, "public");

const readLocktier = (rel) => readFileSync(path.join(locktierDir, rel), "utf8");
const readPublic = (rel) => readFileSync(path.join(publicDir, rel), "utf8");

test("locktier/facts.json is valid canonical v1.5.7 metadata", () => {
  const facts = JSON.parse(readLocktier("facts.json"));

  assert.equal(facts.schemaVersion, "1.0.0");
  assert.equal(facts.updatedAt, "2027-01-01");

  assert.equal(facts.product.name, "LockTier");
  assert.equal(facts.product.disambiguation, "LockTier by OpenDKG");
  assert.equal(facts.product.version, "v1.5.7");
  assert.equal(facts.product.layerCount, 13);
  assert.equal(facts.product.licenseCore, "GPL-3.0-or-later");
  assert.equal(facts.product.cliLeadMagnet, "locktier scan-org .");
  assert.deepEqual(facts.product.platforms, ["Windows", "macOS", "Linux"]);
  for (const key of ["releaseUrl", "siteUrl", "auditUrl", "observatoryUrl", "licenseNeuralWeights"]) {
    assert.ok(typeof facts.product[key] === "string" && facts.product[key].length > 0, `missing product.${key}`);
  }

  const m = facts.verifiedMetrics;
  assert.equal(m.hardeningPhases, 22);
  assert.equal(m.internalRedTeamRounds, "118+");
  assert.equal(m.observatoryTrackedThreats, "581,000+");
  assert.equal(m.bloomIndicators, "328,900+");
  assert.equal(m.bloomSize, "~394 KB");
  assert.equal(m.bloomLookupLatency, "~0.01 ms");
  assert.equal(m.bloomSignature, "ECDSA P-256");
  assert.equal(m.signedRuntimeShields, 17);
  assert.equal(m.lean4FormalProofs, 5);
  assert.equal(m.automatedTests, "4,700+");
  assert.equal(m.criticalFindings, 0);
  assert.equal(m.aiHarnessesSupported, 15);
  assert.equal(m.dnsRules, "972,000+");
  assert.equal(m.neuralSidecarRam, "~59 MB");
  assert.equal(m.neuralModelSize, "~6.2 MB");
  assert.equal(m.neuralLatencyP50, "~2-3 ms");
  assert.equal(m.edgeJudgeDefault, "off");
  assert.equal(m.communitySharingDefault, "off");

  assert.match(facts.pricing.free, /\$0/);
  assert.match(facts.pricing.pro, /\$8\/mo/);
  assert.match(facts.pricing.team, /\$15\/human seat\/mo/);
  assert.match(facts.pricing.enterprise, /Custom/i);
  assert.match(facts.pricing.auditWedge, /\$4,500/);

  const enterprise = readLocktier("enterprise.html");
  for (const needle of ["$8", "$15", "$4,500"]) {
    assert.ok(enterprise.includes(needle), `enterprise.html pricing drift: missing ${needle}`);
  }

  const boundaries = Object.values(facts.honestBoundaries).join(" ");
  assert.match(boundaries, /third-party audit planned/i);
  assert.match(boundaries, /HTTPS payloads/i);
  assert.match(boundaries, /Defender\/EDR/i);
  assert.match(boundaries, /unaffiliated/i);
});

test("built dist/locktier/facts.json is present and matches the source fact sheet", () => {
  const distFacts = path.join(distDir, "locktier", "facts.json");
  if (!existsSync(distFacts)) {
    assert.fail(`missing built fact endpoint: ${distFacts} (run node scripts/build.mjs)`);
  }
  assert.equal(
    readFileSync(distFacts, "utf8").trim(),
    readFileSync(path.join(sourceLocktierDir, "facts.json"), "utf8").trim(),
    "dist/locktier/facts.json drifted from locktier/facts.json",
  );
});

test("locktier/audit.html has no stale Phase 20 / 116-round claims", () => {
  const audit = readLocktier("audit.html");
  assert.doesNotMatch(audit, /20 Phases/);
  assert.doesNotMatch(audit, /All 20 Phases/);
  assert.doesNotMatch(audit, /116\+ Rounds/);
  assert.doesNotMatch(audit, /116\+ internal|All 116 internal|116-round/);

  assert.ok(audit.includes("22 Phases · 118+ Rounds"), "audit stat card must show 22 Phases · 118+ Rounds");
  assert.ok(audit.includes("All 22 Phases"), "audit filter button must read All 22 Phases");

  const rows = audit.match(/data-phase-group="/g) || [];
  assert.equal(rows.length, 22, `#phases-table should contain 22 phase rows, found ${rows.length}`);
});

test("opendkg.org privacy page uses current Bloom metrics and Edge Judge OFF by default", () => {
  const privacy = readPublic("privacy/index.html");
  assert.doesNotMatch(privacy, /307,800\+/);
  assert.doesNotMatch(privacy, /~368 KB/);
  assert.doesNotMatch(privacy, /on by default; 1-click toggleable/i);
  assert.doesNotMatch(privacy, /Edge Neural Judge<\/em> is enabled \(on by default/i);

  assert.ok(privacy.includes("328,900+"), "privacy page missing 328,900+ Bloom indicators");
  assert.ok(privacy.includes("~394 KB"), "privacy page missing ~394 KB Bloom size");
  assert.match(privacy, /Hybrid Edge Neural Judge<\/em> is <strong>OFF by default<\/strong>/);
  assert.match(privacy, /1-click opt-in toggleable/);
});

test("support page and guard page use the reconciled threat funnel numbers", () => {
  const support = readPublic("support/index.html");
  assert.doesNotMatch(support, /266k\+/);
  assert.ok(support.includes("328k+"), "support page missing 328k+ Bloom indicators");

  const guard = readLocktier("guard.html");
  assert.ok(guard.includes("581k+"), "guard page missing 581k+ Observatory observations");
  assert.ok(guard.includes("328,900+"), "guard page missing 328,900+ Bloom indicators");
  assert.ok(guard.includes("assets/threatbridge-observatory-graph.png"), "guard page lost observatory image path");
});

test("campaign attribution redirects are present and keep canonical destinations", () => {
  const redirects = readPublic("_redirects");
  for (const rule of [
    "/go/locktier /locktier/ 302",
    "/go/x-bio /locktier/ 302",
    "/go/x-pin /locktier/ 302",
    "/go/release https://github.com/OpenDKG/LockTier/releases/latest 302",
  ]) {
    assert.ok(redirects.includes(rule), `_redirects missing rule: ${rule}`);
  }
});

test("opendkg.org roadmap preview shows current LockTier v1.5.7, not stale v1.0", () => {
  const home = readPublic("index.html");
  const now = home.match(/<article class="phase phase-now"[\s\S]*?<\/article>/)?.[0] || "";
  const locktierMilestone = now.match(/<p class="milestone-tag">[\s\S]*?<\/p>/)?.[0] || "";

  assert.ok(locktierMilestone.includes('href="/locktier/"'), "roadmap Now card missing LockTier milestone");
  assert.ok(locktierMilestone.includes("v1.5.7"), "roadmap LockTier milestone must display v1.5.7");
  assert.doesNotMatch(locktierMilestone, /v1\.0\b/, "roadmap LockTier milestone still displays stale v1.0");
});

test("locktier/audit.html elevates the internal red-teaming disclosure above the fold", () => {
  const audit = readLocktier("audit.html");
  const hero = audit.match(/<section class="lab-hero[\s\S]*?<\/section>/)?.[0] || "";

  assert.ok(hero, "audit.html missing hero section");
  assert.ok(
    hero.includes("Project-Led Internal Red-Teaming"),
    "audit hero must surface 'Project-Led Internal Red-Teaming'",
  );
  assert.ok(
    hero.includes("Independent Third-Party Audit Planned"),
    "audit hero must surface 'Independent Third-Party Audit Planned'",
  );
});

test("LockTier homepage title and descriptions pair OpenDKG branding with developer security keywords", () => {
  const html = readLocktier("index.html");
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] || "";
  const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || "";

  for (const [label, value] of [["title", title], ["description", description], ["og:title", ogTitle]]) {
    assert.ok(value, `index.html missing ${label}`);
    assert.match(value, /LockTier/, `index.html ${label} missing LockTier`);
    assert.match(value, /OpenDKG/, `index.html ${label} missing OpenDKG`);
    assert.match(value, /AI agent/i, `index.html ${label} missing AI agent keyword`);
    assert.match(value, /zero-MITM/i, `index.html ${label} missing zero-MITM keyword`);
    assert.match(value, /firewall/i, `index.html ${label} missing firewall keyword`);
  }
});

test("LockTier core pages consistently disambiguate LockTier by OpenDKG within SEO length limits", () => {
  for (const rel of ["index.html", "guard.html", "enterprise.html", "audit.html"]) {
    const html = readLocktier(rel);
    const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "";
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] || "";
    const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || "";

    for (const [label, value] of [["title", title], ["description", description], ["og:title", ogTitle]]) {
      assert.ok(value, `${rel} missing ${label}`);
      assert.ok(value.includes("LockTier"), `${rel} ${label} missing LockTier`);
      assert.ok(value.includes("OpenDKG"), `${rel} ${label} missing OpenDKG`);
    }
    assert.ok(title.length <= 70, `${rel} title exceeds 70 chars (${title.length})`);
    assert.ok(description.length <= 160, `${rel} description exceeds 160 chars (${description.length})`);
    assert.ok(ogTitle.length <= 70, `${rel} og:title exceeds 70 chars (${ogTitle.length})`);
  }
});
