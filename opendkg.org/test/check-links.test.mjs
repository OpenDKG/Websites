import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { checkSite } from "../scripts/check-links.mjs";

const page = ({ title, description, canonical, body, head = "" }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  ${head}
</head>
<body>
  <a class="skip" href="#main">Skip</a>
  <main id="main">${body}</main>
</body>
</html>`;

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "opendkg-links-"));
  await mkdir(path.join(root, "ironshroud"), { recursive: true });
  await writeFile(path.join(root, "icon.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>");
  await writeFile(
    path.join(root, "index.html"),
    page({
      title: "Home",
      description: "Home description",
      canonical: "https://opendkg.org/",
      head: '<link rel="icon" href="/icon.svg">',
      body: '<h1>Home</h1><a href="/ironshroud/#what">IronShroud</a><a href="#main">Main</a>',
    }),
  );
  await writeFile(
    path.join(root, "ironshroud", "index.html"),
    page({
      title: "IronShroud",
      description: "IronShroud description",
      canonical: "https://opendkg.org/ironshroud/",
      body: '<h1>IronShroud</h1><h2 id="what">What</h2>',
    }),
  );
  await writeFile(
    path.join(root, "sitemap.xml"),
    `<?xml version="1.0"?><urlset><url><loc>https://opendkg.org/</loc></url><url><loc>https://opendkg.org/ironshroud/</loc></url></urlset>`,
  );
  return root;
}

test("accepts a valid site", async () => {
  const root = await fixture();
  try {
    const result = await checkSite(root);
    assert.deepEqual(result.errors, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects an exact-case route mismatch", async () => {
  const root = await fixture();
  try {
    const home = path.join(root, "index.html");
    const html = await readFile(home, "utf8");
    await writeFile(home, html.replace('href="/ironshroud/#what"', 'href="/IronShroud/#what"'));
    const result = await checkSite(root);
    assert.match(result.errors.join("\n"), /missing target \/IronShroud\/#what/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects a missing anchor", async () => {
  const root = await fixture();
  try {
    const home = path.join(root, "index.html");
    const html = await readFile(home, "utf8");
    await writeFile(home, html.replace('href="/ironshroud/#what"', 'href="/ironshroud/#missing"'));
    const result = await checkSite(root);
    assert.match(result.errors.join("\n"), /missing anchor #missing/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
