import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseCatalog } from "../src/readme.ts";

const projects = parseCatalog(
  readFileSync(new URL("../README.md", import.meta.url), "utf8"),
);
test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (r) => r.abort());
});

test("one row per creator with direct source links and playback only on request", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "media") requests.push(r.url());
  });
  await page.goto("/");
  const rows = page.locator("main li");
  expect(await rows.evaluateAll((items) => items.map((el) => el.id))).toEqual(
    projects.filter((p) => p.section === "creators").map((p) => p.id),
  );
  const tops = await rows.evaluateAll((items) =>
    items.map((el) => el.getBoundingClientRect().top),
  );
  expect(tops.every((top, i) => i === 0 || top > tops[i - 1])).toBe(true);
  await expect(
    page.locator(
      'iframe,script[src*="twitter"],video,aside,dialog,main p,.tags,#noita',
    ),
  ).toHaveCount(0);
  expect(requests).toEqual([]);
  const row = page.locator("#siege");
  await expect(row.locator(".identity > span")).toHaveText([
    "Isaac Dobbins",
    "@idobbins",
  ]);
  await expect(row.locator(".name")).toHaveAttribute(
    "href",
    "https://x.com/idobbins",
  );
  const sources = row.getByRole("link", { name: /Original post by @idobbins/ });
  await expect(sources.nth(0)).toHaveAttribute("href", /2131884555707863115$/);
  await expect(sources.nth(1)).toHaveAttribute("href", /2135881804590825716$/);
  await row.locator(".poster").nth(1).click();
  await expect(row.getByText("Open original")).toHaveAttribute(
    "href",
    /2135881804590825716$/,
  );
  await page.locator("#jovan .poster").first().click();
  await expect(page.locator("#jovan .screen a")).toBeVisible();
  expect(requests.slice(-3).map((url) => url.match(/x(\d+)\//)?.[1])).toEqual([
    "2160",
    "1080",
    "720",
  ]);
  await expect(page.locator(".screen")).toHaveCount(1);
});

test("games stay separate and legacy links land on the right entry", async ({
  page,
}) => {
  await page.goto("/?project=grimorium");
  await expect(page.locator("#grimorium")).toBeInViewport();
  await expect(page.locator("main li")).toHaveCount(
    projects.filter((p) => p.section === "library").length,
  );
  await expect(page.locator("#noita")).toBeAttached();
  await page.locator("#grimorium .poster").first().click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /youtube-nocookie.com\/embed\/RsKU42ic850/,
  );
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("link", { name: "Creators", exact: true }).click();
  await expect(page.locator("#noita")).toHaveCount(0);
});

test("small touch screens scroll through posts without widening the page", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
    isMobile: true,
  });
  await page.route("https://**/*", (r) => r.abort());
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "media") requests.push(r.url());
  });
  await page.goto("/?project=jovan");
  const row = page.locator("#jovan");
  await expect(row).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(row.locator(".poster")).toHaveCount(4);
  await row.getByText("20 photos").tap();
  await row.getByRole("button", { name: "Next image" }).tap();
  await expect(row.locator(".toolbar")).toContainText("2 / 20");
  await row.locator(".poster").last().tap();
  await expect(row.locator(".screen a")).toBeVisible();
  expect(requests[0]).toMatch(/x1080\//);
  await expect(row.locator(".source").last()).toBeInViewport();
  await page.close();
});

test("a README preview selects the requested clip or gallery and ignores unknown media", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/?project=grimorium&demo=0jq9tyD3_-k");
  await expect(page.locator("#grimorium iframe")).toHaveAttribute(
    "src",
    /embed\/0jq9tyD3_-k/,
  );
  await expect(page.locator("#grimorium iframe")).toBeInViewport();
  await page.goto("/?project=jovan&demo=2135507582018003154");
  await expect(page.locator("#jovan .toolbar")).toContainText("1 / 20");
  await page.goto("/?project=vrchat&demo=2136286308914061594");
  await expect(page.locator("#vrchat .screen a")).toHaveAttribute(
    "href",
    /2136286308914061594$/,
  );
  await expect(page.locator("#vrchat .poster").nth(1)).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.goto("/?project=vrchat&demo=unknown");
  await expect(page.locator(".player")).toHaveCount(0);
});

test("the game index links to the creator’s demos without repeating them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/?view=library");
  const game = page.locator("#brickadia-game");
  await expect(game.locator(".poster")).toHaveCount(0);
  await game.getByRole("link", { name: "Demos by @brickadiagame" }).click();
  const row = page.locator("#brickadia");
  await expect(row).toBeInViewport();
  await expect(row.locator(".name")).toContainText("Brickadia");
  await expect(row.locator(".handle")).toHaveText("@brickadiagame");
  await expect(row.locator(".poster")).toHaveCount(4);
  await expect(page.locator("#water .handle")).toHaveText("@johnlin9665");
  await expect(page.locator("#ue5 .handle")).toHaveText("@bw2012");
  await expect(page.locator("#cortex .handle")).toHaveText("@Data01");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
