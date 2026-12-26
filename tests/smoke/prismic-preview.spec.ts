import { test, expect } from "@playwright/test";

// Closing the Prismic toolbar fires `prismicPreviewEnd` on window. The editor must
// land on the published page. This holds @prismicio/svelte's PrismicPreview to
// SvelteKit 3's goto() options: 2.x passed options that kit 3 refuses in dev.
test("ending a Prismic preview reaches the published page", async ({ page, context, baseURL }) => {
  // Room for a cold dev server's first compile.
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let toolbar = "";
  await page.route(/prismic\.io\/prismic\.js/, (route) => {
    toolbar = route.request().url();
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  await context.addCookies([{ name: "io.prismic.preview", value: "{}", url: baseURL! }]);
  await page.goto("/preview", { waitUntil: "load" });
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  // The preview session loads the toolbar @prismicio/svelte 3 is written for.
  await expect.poll(() => toolbar).not.toBe("");
  expect(new URL(toolbar).searchParams.get("v")).toBe("5");

  await page.evaluate(() =>
    window.dispatchEvent(new Event("prismicPreviewEnd", { cancelable: true })),
  );
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  expect(errors).toEqual([]);
});

// A share link from the v5 toolbar carries a session and no preview token.
test("a session cookie alone loads the toolbar", async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await page.route(/prismic\.io\/prismic\.js/, (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await context.addCookies([{ name: "io.prismic.previewSession", value: "x", url: baseURL! }]);
  const toolbar = page.waitForRequest(/prismic\.io\/prismic\.js/);
  await page.goto("/preview");
  await toolbar;
});
