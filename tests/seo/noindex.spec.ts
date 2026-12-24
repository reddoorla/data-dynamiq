import { test, expect } from "@playwright/test";

// /slice-simulator and the /preview copies of real pages answer 200 on the
// client's domain. None is a page of the client's site, so each must tell
// crawlers not to index it. The real pages must stay indexable: a rule that
// marked everything would pass the first half of this file. (The scaffold's
// component gallery was listed here until it was deleted;
// tests/smoke/scaffold-gone.spec.ts holds that.)
// It reads the HTML the server sends, as a crawler does, and needs no browser.

const notSitePages = [
  "/slice-simulator",
  "/preview",
  // The [uid] half of the preview segment, not only its index.
  "/preview/home",
];

// /home is a Prismic `[uid]` page: a different route id from `/`, so a rule
// that swept up every [uid] page would fail here. (/privacy cannot fail this
// way: its own `noindex: false` merges over the layout's.)
const sitePages = ["/", "/privacy", "/home"];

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
  // Any robots meta, whatever its attribute order or quoting.
  return [...html.matchAll(/<meta\b[^>]*\bname=["']robots["'][^>]*>/g)].map(
    (match) => /\bcontent=["']([^"']*)["']/.exec(match[0])?.[1] ?? "",
  );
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
