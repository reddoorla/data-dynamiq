import { test, expect } from "@playwright/test";

// This repo was forked from Reddoor's wireframer scaffold and still ships its
// component gallery (/navs, /footers, ... titled "... | Reddoor Wireframer",
// with lorem ipsum). On 2026-12-22 all fourteen answered 200 on
// www.datadynamiq.com with no robots meta, as did /slice-simulator and the
// /preview copy of the home page. None is a page of the client's site, so each
// must tell crawlers not to index it. The real pages must stay indexable: a
// rule that marked everything would pass the first half of this file.
// It reads the HTML the server sends, as a crawler does, and needs no browser.

const notSitePages = [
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
  "/slice-simulator",
  "/preview",
];

const sitePages = ["/", "/privacy"];

async function robotsMeta(
  request: import("@playwright/test").APIRequestContext,
  path: string,
): Promise<string[]> {
  const response = await request.get(path);
  expect(response.ok(), `${path}: HTTP ${response.status()}`).toBe(true);
  const html = await response.text();
  // Guards the reader: every page's head has a <title>, so a response this
  // regex cannot read (an empty body, a JSON error) fails here, not below.
  expect(html, `${path}: no <title> in the response`).toMatch(/<title>/);
  return [...html.matchAll(/<meta\s+name="robots"\s+content="([^"]*)"/g)].map((match) => match[1]);
}

for (const path of notSitePages) {
  test(`${path} is not a page of the site and says noindex`, async ({ request }) => {
    expect(await robotsMeta(request, path)).toEqual(["noindex"]);
  });
}

for (const path of sitePages) {
  test(`${path} is a page of the site and carries no robots meta`, async ({ request }) => {
    expect(await robotsMeta(request, path)).toEqual([]);
  });
}
