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

// The pages whose links are read, with the status each must answer: reading a
// 404 in place of a real page would find no links and pass. /another-page is
// left out: it is blank, and can be unpublished in the shared repository.
const linkingPages = { "/": 200, "/privacy": 200, "/home": 200, "/this-uid-does-not-exist": 404 };

// Links to other sites do not count: /plans or /teams is a common path.
const ORIGIN = "https://www.datadynamiq.com";
const OWN_HOSTS = ["www.datadynamiq.com", "datadynamiq.com"];
const ownPaths = (urls: string[]) =>
  urls
    .filter((url) => URL.canParse(url, ORIGIN))
    .map((url) => new URL(url, ORIGIN))
    .filter((url) => OWN_HOSTS.includes(url.hostname))
    .map((url) => url.pathname.replace(/(?<=.)\/$/, ""));
const deletedIn = (urls: string[]) => ownPaths(urls).filter((p) => deletedPaths.includes(p));

async function hrefs(request: APIRequestContext, path: string, status: number) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(status);
  const html = await response.text();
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
  const found: Record<string, string[]> = {};
  for (const [path, status] of Object.entries(linkingPages)) {
    found[path] = await hrefs(request, path, status);
  }
  // Guards the reader: the home page links to /privacy, the 404 page to /.
  expect(ownPaths(found["/"])).toContain("/privacy");
  expect(ownPaths(found["/this-uid-does-not-exist"])).toContain("/");
  expect(deletedIn(Object.values(found).flat())).toEqual([]);
});

// The site has no sitemap today (/sitemap.xml answers 404), so this only bites
// once one is added.
test("a sitemap, if there is one, lists no deleted path", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect([200, 404]).toContain(response.status());
  if (response.status() === 404) return;
  const xml = await response.text();
  expect(xml, "a sitemap index: read its child sitemaps here too").not.toContain("<sitemapindex");
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)];
  expect(locs.length, "a sitemap with no <loc> this can read").toBeGreaterThan(0);
  expect(deletedIn(locs.map((match) => match[1]))).toEqual([]);
});
