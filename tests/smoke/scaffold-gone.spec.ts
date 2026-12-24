import { test, expect, type APIRequestContext } from "@playwright/test";

// Until 2026-12-24 this repo still shipped the fourteen component-gallery
// routes of the wireframer scaffold it was forked from: placeholder pages
// titled "... | Reddoor Wireframer", public on the client's domain. They were
// deleted; this file fails if one comes back, whichever way it does: a route
// folder restored here, or a `page` document with that uid published in the
// shared `reddoor-wireframer` Prismic repository, which `[uid]` would render.
// It reads what the server sends and needs no browser.
const deletedPaths = [
  "/blogs",
  "/contacts",
  "/content",
  "/ctas",
  "/faqs",
  "/footers",
  "/lists",
  "/mastheads",
  "/navs",
  "/plans",
  "/sliders",
  "/teams",
  "/testimonials",
  "/values",
];

// Every page the site serves; the last one is the 404 page.
const sitePages = ["/", "/privacy", "/home", "/another-page", "/this-uid-does-not-exist"];

const ORIGIN = "https://site.invalid";
const pathOf = (url: string) => new URL(url, ORIGIN).pathname.replace(/(?<=.)\/$/, "");
const deletedIn = (urls: string[]) => urls.map(pathOf).filter((p) => deletedPaths.includes(p));

async function hrefs(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  return [...html.matchAll(/\bhref=["']([^"']*)["']/g)].map((match) => match[1]);
}

for (const path of deletedPaths) {
  test(`${path} is gone: the site's own 404 page`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
    // src/routes/+error.svelte, not a bare server error.
    expect(await response.text()).toContain("Return home");
  });
}

test("no page links to a deleted path", async ({ request }) => {
  const byPage = await Promise.all(sitePages.map((path) => hrefs(request, path)));
  // Guards the reader: the home page links to /privacy, the 404 page to /.
  expect(byPage[0].map(pathOf)).toContain("/privacy");
  expect(byPage[4]).toContain("/");
  expect(deletedIn(byPage.flat())).toEqual([]);
});

// The site has no sitemap today (/sitemap.xml answers 404), so this only bites
// once one is added.
test("a sitemap, if there is one, lists no deleted path", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect([200, 404]).toContain(response.status());
  if (response.status() === 404) return;
  const locs = [...(await response.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)];
  expect(locs.length, "a sitemap with no <loc> this can read").toBeGreaterThan(0);
  expect(deletedIn(locs.map((match) => match[1]))).toEqual([]);
});
