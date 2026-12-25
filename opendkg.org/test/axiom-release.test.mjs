import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = process.env.OPENDKG_SITE_DIR
  ? path.resolve(process.env.OPENDKG_SITE_DIR)
  : path.resolve(root, "..", "dist");
const read = (rel) => readFile(path.join(publicDir, rel), "utf8");

const PAGES = {
  home: "index.html",
  locktier: "locktier/index.html",
  transparency: "transparency/index.html",
};

const STALE = [
  /unreleased/i,
  /No public download or application repository yet/i,
  /Public download links are not live yet/i,
  /will appear here when the public releases/i,
  /Follow development/i,
  /will be added at launch/i,
];

const RELEASES = "https://github.com/OpenDKG/LockTier/releases/latest";
const SOURCE_ORG = "https://github.com/OpenDKG/LockTier";
const SOURCE_UPSTREAM = "https://github.com/a-51-50/LockTier";

test("build output contains expected site files and excludes LockTier housekeeping files", () => {
  for (const required of [
    "_headers",
    "404.html",
    "robots.txt",
    "sitemap.xml",
    "locktier/index.html",
    "locktier/audit.html",
    "locktier/enterprise.html",
    "locktier/guard.html",
    "locktier/assets/locktier-comparison.svg",
  ]) {
    assert.ok(existsSync(path.join(publicDir, required)), `missing ${required} in ${publicDir}`);
  }

  for (const excluded of [
    "locktier/README.md",
    "locktier/.gitignore",
    "locktier/.gitattributes",
    "locktier/.github",
  ]) {
    assert.ok(!existsSync(path.join(publicDir, excluded)), `unexpected ${excluded} in ${publicDir}`);
  }
});

test("stale availability wording is gone", async () => {
  for (const [name, rel] of Object.entries(PAGES)) {
    const html = await read(rel);
    for (const pattern of STALE) {
      assert.doesNotMatch(html, pattern, `${name} still matches ${pattern}`);
    }
  }
});

test("stable public release and source links are present", async () => {
  const locktier = await read(PAGES.locktier);
  assert.ok(locktier.includes(`href="${RELEASES}"`), "locktier lacks releases/latest link");
  assert.ok(locktier.includes(`href="${SOURCE_UPSTREAM}"`) || locktier.includes(`href="${SOURCE_ORG}"`), "locktier lacks public source link");
  assert.doesNotMatch(locktier, /releases\/(tag|download)\//, "locktier pins a specific release");

  const home = await read(PAGES.home);
  assert.ok(home.includes(`href="${SOURCE_UPSTREAM}"`) || home.includes(`href="${SOURCE_ORG}"`), "home lacks LockTier source link");

  const transparency = await read(PAGES.transparency);
  assert.ok(transparency.includes(`href="${SOURCE_ORG}"`), "transparency lacks LockTier source link");
});

test("support and video additions are preserved", async () => {
  assert.ok((await read(PAGES.home)).includes('href="/support/"'), "home lost the support link");
  const locktier = await read(PAGES.locktier);
  assert.ok(locktier.includes('href="https://opendkg.org/support/"'), "locktier lost the support link");
  assert.ok(locktier.includes('id="videos"'), "locktier lost the videos section");
  assert.ok(locktier.includes("youtu.be/uDLEmMsGQYI"), "locktier lost the community video");
  assert.ok(locktier.includes("youtu.be/heKQo3v17Sg"), "locktier lost the enterprise video");
});

test("LockTier release and platform coverage are clearly stated", async () => {
  for (const rel of [PAGES.home, PAGES.locktier]) {
    const html = await read(rel);
    assert.match(html, /Windows/i, `${rel} lacks Windows`);
    assert.match(html, /macOS/i, `${rel} lacks macOS`);
    assert.match(html, /Linux/i, `${rel} lacks Linux`);
  }
  const locktier = await read(PAGES.locktier);
  assert.ok(locktier.includes("SHA256SUMS.txt"), "locktier lacks the checksum note");
  assert.match(locktier, /ad-hoc signed/, "locktier lacks the macOS signing note");
  const description = locktier.match(/<meta name="description" content="([^"]+)"/)?.[1] || "";
  assert.match(description, /Windows, macOS, and Linux/i, "meta description must list all platforms");
  assert.doesNotMatch(locktier, /pending clean-machine QA/i);
});

test("transparency no longer claims the download arrives at launch", async () => {
  const html = await read(PAGES.transparency);
  assert.doesNotMatch(html, /Launching/);
});
