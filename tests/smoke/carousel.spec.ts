import { test, expect } from "@playwright/test";

// Below 1024px the home page's "Evolving Digital Age" boxes are a carousel. Its
// controls must work without a swipe: a keyboard user reaches each box through
// the dots or the two arrows, and each control says what it does.

// The first navigation can meet a cold dev server that compiles for well over
// the default 30 s before it hydrates.
test.describe.configure({ timeout: 90_000 });

for (const viewport of [
  { width: 390, height: 844 },
  { width: 900, height: 1000 },
])
  test.describe(`the home page carousel at ${viewport.width} wide`, () => {
    test.use({ viewport });

    const box = (page: import("@playwright/test").Page, text: RegExp) =>
      page.getByText(text).first();
    const first = /lead with innovation/i;
    const second = /say goodbye to backlogs/i;
    const third = /collaborate with ease/i;

    test.beforeEach(async ({ page }) => {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      await box(page, first).scrollIntoViewIfNeeded();
      await expect(box(page, second)).not.toBeInViewport();
    });

    test("the dots are named buttons that bring each box into view from the keyboard", async ({
      page,
    }) => {
      const dot = (n: number) => page.getByRole("button", { name: `Show item ${n} of 3` });
      await expect(dot(1)).toHaveAttribute("aria-current", "true");

      await dot(1).focus();
      await page.keyboard.press("Tab");
      await expect(dot(2)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(box(page, second)).toBeInViewport();
      await expect(dot(2)).toHaveAttribute("aria-current", "true");
      await expect(dot(1)).not.toHaveAttribute("aria-current");

      await page.keyboard.press("Tab");
      await expect(dot(3)).toBeFocused();
      await page.keyboard.press("Space");
      await expect(box(page, third)).toBeInViewport();
      await expect(dot(3)).toHaveAttribute("aria-current", "true");
    });

    test("the arrows are named, and one with nowhere to go is not a tab stop", async ({ page }) => {
      const previous = page.getByRole("button", { name: "Previous item" });
      const next = page.getByRole("button", { name: "Next item" });
      await expect(previous).toBeDisabled();
      await next.focus();
      await page.keyboard.press("Enter");
      await expect(box(page, second)).toBeInViewport();
      await expect(previous).toBeEnabled();
      await page.keyboard.press("Enter");
      await expect(box(page, third)).toBeInViewport();
      await expect(next).toBeDisabled();
      // The arrow is gone from under the keyboard, so the focus is on this item's dot.
      await expect(page.getByRole("button", { name: "Show item 3 of 3" })).toBeFocused();
      await previous.focus();
      await page.keyboard.press("Enter");
      await expect(previous).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Show item 1 of 3" })).toBeFocused();
    });
  });

test("at desktop width, where all three boxes show, the carousel has no controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/collaborate with ease/i).first()).toBeAttached();
  await expect(page.getByRole("button", { name: /item/i })).toHaveCount(0);
});
