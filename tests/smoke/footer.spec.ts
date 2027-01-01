import { test, expect } from "@playwright/test";

// The footer said 2024 until the end of 2026 (reddoorla/reddoor-maintenance#2306).
test("the home footer's copyright is the current year", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("footer")).toContainText(`©${new Date().getFullYear()} Data Dynamiq`);
});
