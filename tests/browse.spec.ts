import { test, expect } from "@playwright/test";
import { projects } from "../src/catalog.ts";

test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (r) => r.abort());
});
test("creator view has original sources, without the full tweet or editorial text", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("main li")).toHaveCount(
    projects.filter((p) => p.section === "creators").length,
  );
  await expect(
    page.locator(
      'iframe,script[src*="twitter"],video,aside,dialog,main p,.tags,#noita',
    ),
  ).toHaveCount(0);
  const row = page.locator("#siege");
  await expect(row.locator(".name")).toHaveText("@idobbins");
  await expect(row.locator(".name")).toHaveAttribute(
    "href",
    "https://x.com/idobbins",
  );
  const source = row.getByRole("link", { name: "Original post by @idobbins" });
  await expect(source).toHaveAttribute("href", /2131884555707863115$/);
  await row.getByRole("button", { name: "Next demo by @idobbins" }).click();
  await expect(source).toHaveAttribute("href", /2135881804590825716$/);
  await row.getByRole("button", { name: "Play Demo by @idobbins" }).click();
  await expect(row.getByText("Watch at source")).toHaveAttribute(
    "href",
    /2135881804590825716$/,
  );
});
test("games stay separate, legacy links land on the right entry, players load on click", async ({
  page,
}) => {
  await page.goto("/?project=grimorium");
  await expect(page.locator("#grimorium")).toBeInViewport();
  await expect(page.locator("main li")).toHaveCount(
    projects.filter((p) => p.section === "library").length,
  );
  await expect(page.locator("#noita")).toBeAttached();
  await page.locator("#grimorium .poster").click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /youtube-nocookie.com\/embed\/RsKU42ic850/,
  );
  await page
    .locator("#grimorium")
    .getByRole("button", { name: /Next demo/ })
    .click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("link", { name: "Creators", exact: true }).click();
  await expect(page.locator("#noita")).toHaveCount(0);
});
test("narrow screens keep handles and controls in the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?project=jovan");
  await expect(page.locator("#jovan")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .locator("#jovan")
    .getByRole("button", { name: /Next demo/ })
    .click();
  await expect(page.locator("#jovan .source")).toHaveAttribute(
    "href",
    /2135507582018003154$/,
  );
});
