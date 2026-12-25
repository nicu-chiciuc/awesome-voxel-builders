import { test, expect } from "@playwright/test";
import { projects } from "../src/catalog.ts";
test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (r) => r.abort());
});
test("filter by builder, open a connected project, return and reset", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(projects.length);
  await page.getByRole("searchbox").fill("jovanovic");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(
    page.getByText("Post unavailable", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Voxel game in progress", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Svet/ }).click();
  await expect(dialog.getByRole("heading", { name: "Svet" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("searchbox")).toHaveValue("jovanovic");
  await page.getByRole("searchbox").fill("empty12345");
  await page.getByText("Clear search and filters").click();
  await page.getByRole("button", { name: "Shuffle projects" }).click();
  await expect(page.locator("article")).toHaveCount(projects.length);
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator("article .media")).toHaveCount(0);
});
test("phone browsing, clip switching, deep links and topic discovery", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?project=grimorium");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Next clip" }).click();
  await expect(
    dialog.getByRole("link", { name: /Creature damage/ }).first(),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Magic", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("article")).toHaveCount(
    projects.filter((p) => p.tags.includes("Magic")).length,
  );
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("button", { name: /Engines & tools/ }).click();
  await expect(page.locator("article")).toHaveCount(
    projects.filter((p) => p.type === "Engine & tool").length,
  );
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
});
test("discover the inspiration for a game without losing the list", async ({
  page,
}) => {
  await page.goto("/?view=list");
  const related = page.getByRole("button", {
    name: "Related to Grimorium",
    exact: true,
  });
  await related.click();
  await page
    .getByRole("button", {
      name: /Noita Nolla Games Inspiration for Grimorium/,
    })
    .click();
  await expect(page.getByRole("dialog", { name: "Noita" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(related).toHaveAttribute("aria-expanded", "true");
});
