import { expect, test } from "@playwright/test";

test("homepage brand links expose their visible names to assistive technology", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.locator("header.site-header .brand-lockup")).toHaveAccessibleName(/toolora\./i);
  await expect(page.locator("footer.site-footer .brand-lockup")).toHaveAccessibleName("toolora.");
});

test("homepage mobile stat text has readable contrast and footer links have touch-sized targets", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const statColor = await page.locator(".stat-item small").first().evaluate((element) => getComputedStyle(element).color);
  expect(statColor).toBe("rgb(102, 117, 139)");

  const footerHeights = await page.locator(".footer-links a").evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().height)
  );
  expect(footerHeights.length).toBeGreaterThan(0);
  expect(footerHeights.every((height) => height >= 44)).toBe(true);
});
