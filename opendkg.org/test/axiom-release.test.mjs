import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// dist/ironshroud/ is skipped by scripts/check-links.mjs, so these pages are asserted directly.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = process.env.OPENDKG_SITE_DIR
  ? path.resolve(process.env.OPENDKG_SITE_DIR)
  : path.resolve(root, "..", "dist");
const read = (rel) => readFile(path.join(publicDir, rel), "utf8");

const PAGES = {
  home: "index.html",
  ironshroud: "ironshroud/index.html",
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

const RELEASES = "https://github.com/OpenDKG/IronShroud/releases/latest";
const SOURCE = "https://github.com/OpenDKG/IronShroud";

async function textFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await textFiles(full)));
    else if (/\.(html|js|css|md|txt|xml|json)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

test("build output contains expected site files and excludes IronShroud housekeeping files", () => {
  for (const required of [
    "_headers",
    "404.html",
    "robots.txt",
    "sitemap.xml",
    "ironshroud/index.html",
    "ironshroud/pentesting.html",
  ]) {
    assert.ok(existsSync(path.join(publicDir, required)), `missing ${required} in ${publicDir}`);
  }

  for (const excluded of [
    "ironshroud/README.md",
    "ironshroud/.gitignore",
    "ironshroud/.gitattributes",
    "ironshroud/.github",
  ]) {
    assert.ok(!existsSync(path.join(publicDir, excluded)), `unexpected ${excluded} in ${publicDir}`);
  }
});

test("stale IronShroud availability wording is gone", async () => {
  for (const [name, rel] of Object.entries(PAGES)) {
    const html = await read(rel);
    for (const pattern of STALE) {
      assert.doesNotMatch(html, pattern, `${name} still matches ${pattern}`);
    }
  }
});

test("stable public release and source links are present", async () => {
  for (const rel of [PAGES.home, PAGES.ironshroud]) {
    const html = await read(rel);
    assert.ok(html.includes(`href="${RELEASES}"`), `${rel} lacks releases/latest link`);
    assert.ok(html.includes(`href="${SOURCE}"`), `${rel} lacks public source link`);
    assert.doesNotMatch(html, /releases\/(tag|download)\//, `${rel} pins a specific release`);
  }
  const transparency = await read(PAGES.transparency);
  assert.ok(transparency.includes(`href="${SOURCE}"`), "transparency lacks IronShroud source link");
});

test("no private canonical upstream is referenced from public pages", async () => {
  const privateOwner = ["a", "51", "50"].join("-");
  for (const file of await textFiles(publicDir)) {
    const text = await readFile(file, "utf8");
    assert.ok(!text.includes(privateOwner), `${file} references the private upstream`);
  }
});

test("donation and video additions are preserved", async () => {
  assert.ok((await read(PAGES.home)).includes('href="/donate/"'), "home lost the donate link");
  const ironshroud = await read(PAGES.ironshroud);
  assert.ok(ironshroud.includes('href="https://opendkg.org/support/"'), "ironshroud lost the donate link");
  assert.ok(ironshroud.includes('id="videos"'), "ironshroud lost the videos section");
  assert.ok(ironshroud.includes("youtu.be/mbIE4DqWYQU"), "ironshroud lost the explainer video");
  assert.ok(ironshroud.includes("youtu.be/QkPPoDt-GYQ"), "ironshroud lost the agent-secrets video");
});

test("IronShroud release and platform coverage are clearly stated", async () => {
  for (const rel of [PAGES.home, PAGES.ironshroud]) {
    const html = await read(rel);
    assert.match(html, /Windows x64/, `${rel} lacks Windows x64`);
    assert.match(html, /macOS/i, `${rel} lacks macOS`);
    assert.match(html, /Linux/i, `${rel} lacks Linux`);
  }
  const ironshroud = await read(PAGES.ironshroud);
  assert.ok(ironshroud.includes("SHA256SUMS.txt"), "ironshroud lacks the checksum note");
  assert.match(ironshroud, /ad-hoc signed/, "ironshroud lacks the macOS signing note");
  const description = ironshroud.match(/<meta name="description" content="([^"]+)"/)?.[1] || "";
  assert.match(description, /Windows, macOS, and Linux/i, "meta description must list all platforms");
  assert.doesNotMatch(ironshroud, /Control you can trust/i);
  assert.doesNotMatch(ironshroud, /pending clean-machine QA/i);
});

test("transparency no longer claims the download arrives at launch", async () => {
  const html = await read(PAGES.transparency);
  assert.doesNotMatch(html, /Launching/);
});
