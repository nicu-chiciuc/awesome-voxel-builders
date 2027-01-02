import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import posts from "../src/posts.json" with { type: "json" };
import { parseCatalog } from "../src/readme.ts";

const projects = parseCatalog(
  readFileSync(new URL("../README.md", import.meta.url), "utf8"),
);
test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (r) => r.abort());
});

test("the X list and repository fit beside the title on small screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Follow on X" })).toHaveAttribute(
    "href",
    "https://x.com/i/lists/2137281697548841030",
  );
  await expect(header.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/nicu-chiciuc/awesome-voxel-builders",
  );
  await page.evaluate(() => document.fonts.ready);
  const bounds = await header.locator("a").evaluateAll((links) =>
    links.map((link) => link.getBoundingClientRect().toJSON()),
  );
  expect(bounds[0].right).toBeLessThan(bounds[1].left);
  expect(bounds[1].right).toBeLessThan(bounds[2].left);
  expect(bounds[2].right).toBeLessThanOrEqual(320);
  const intro = header.getByText(
    "Demos from people building voxel games and physics sandboxes. Order is randomized on each refresh.",
  );
  await expect(intro).toBeVisible();
  const lines = await intro.evaluate((el) => {
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    return Math.round(el.getBoundingClientRect().height / lineHeight);
  });
  expect(lines).toBeLessThanOrEqual(3);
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
  const order = () => rows.evaluateAll((items) => items.map((el) => el.id));
  const initial = await order();
  expect([...initial].sort()).toEqual(projects.map((p) => p.id).sort());
  const tops = await rows.evaluateAll((items) =>
    items.map((el) => el.getBoundingClientRect().top),
  );
  expect(tops.every((top, i) => i === 0 || top > tops[i - 1])).toBe(true);
  await expect(
    page.locator(
      'iframe,script[src*="twitter"],video,aside,dialog,main p,nav,blockquote',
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
  await expect(sources.nth(0)).toHaveAttribute("href", /2135881804590825716$/);
  await expect(sources.nth(2)).toHaveAttribute("href", /2131884555707863115$/);
  await row.getByRole("button", { name: /Truck impact/ }).click();
  await expect(row.getByText("Open original")).toHaveAttribute(
    "href",
    /2135881804590825716$/,
  );
  await page.getByRole("button", { name: /Colored light/ }).click();
  await expect(page.locator("#jovan .screen a")).toBeVisible();
  expect(requests.slice(-3).map((url) => url.match(/x(\d+)\//)?.[1])).toEqual([
    "2160",
    "1080",
    "720",
  ]);
  await expect(page.locator(".screen")).toHaveCount(1);
  expect(await order()).toEqual(initial);
});

test("each creator shows their README topics beside or above the demos", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const project of projects) {
    const labels = page.locator(`#${project.id} .credit .topics span`);
    await expect(labels).toHaveText(project.topics);
  }

  for (const width of [320, 390, 801, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    const clipped = await page.locator(".topics").evaluateAll((groups) =>
      groups.flatMap((labels) => {
        const row = labels.closest("li")!;
        const box = labels.getBoundingClientRect();
        const strip = row.querySelector(".strip")!.getBoundingClientRect();
        const overlaps = box.bottom > strip.top && box.right > strip.left;
        const fits = box.height > 0 && labels.scrollWidth <= labels.clientWidth;
        return fits && !overlaps ? [] : [row.id];
      }),
    );
    expect(clipped, `topics at ${width}px`).toEqual([]);
  }
});

test("game links land on the right entry in the same list", async ({
  page,
}) => {
  await page.goto("/?project=grimorium");
  await expect(page.locator("#grimorium")).toBeInViewport();
  await expect(page.locator("main li")).toHaveCount(projects.length);
  await expect(page.locator("#noita")).toBeAttached();
  await page
    .getByRole("button", { name: /Build a spell in two dimensions/ })
    .click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /youtube-nocookie.com\/embed\/RsKU42ic850/,
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator("#cory")).toBeAttached();
  await expect(page.locator("blockquote")).toHaveCount(0);
});

test("desktop rows show four full previews and a glimpse of the next one", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [801, 960, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const posters = page.locator("#siege .poster");
    await posters.first().scrollIntoViewIfNeeded();
    await expect(posters.nth(3)).toBeInViewport({ ratio: 0.99 });
    await expect(posters.nth(4)).toBeInViewport({ ratio: 0.2 });
    await expect(posters.nth(4)).not.toBeInViewport({ ratio: 0.5 });
    await expect(page.locator("#mdtools .browse")).toHaveCount(0);
  }
});

test("arrows sit on the thumbnail edges and only show available directions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const row = page.locator("#siege");
  const next = row.getByRole("button", { name: /Next posts/ });
  const previous = row.getByRole("button", { name: /Previous posts/ });
  for (const width of [1440, 801, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await row.scrollIntoViewIfNeeded();
    const strip = (await row.locator(".posts").boundingBox())!;
    const poster = (await row.locator(".poster").first().boundingBox())!;
    const center = poster.y + poster.height / 2;
    await expect(previous).toBeHidden();
    const right = (await next.boundingBox())!;
    expect(right.y + right.height / 2).toBeCloseTo(center, 0);
    expect(right.x + right.width).toBeGreaterThanOrEqual(
      strip.x + strip.width - 8,
    );
    await next.click();
    await expect(previous).toBeVisible();
    const left = (await previous.boundingBox())!;
    expect(left.y + left.height / 2).toBeCloseTo(center, 0);
    expect(left.x).toBeLessThanOrEqual(strip.x);
    await previous.click();
    await expect(previous).toBeHidden();
  }
});

test("desktop readers can page through a long row with a mouse or keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const row = page.locator("#jovan");
  const next = row.getByRole("button", { name: /Next posts/ });
  const previous = row.getByRole("button", { name: /Previous posts/ });
  await expect(page.locator("#bennett .browse")).toHaveCount(0);
  await expect(previous).toBeHidden();
  await expect(row.locator(".posts")).not.toHaveCSS("mask-image", "none");
  await expect(row.locator(".poster").last()).not.toBeInViewport();
  await next.click();
  await expect(row.locator(".poster").last()).toBeInViewport({ ratio: 0.99 });
  await expect(next).toBeHidden();
  await expect(row.locator(".posts")).toHaveCSS("mask-image", "none");
  await previous.press("Enter");
  await expect(previous).toBeHidden();
  await expect(row.locator(".poster").first()).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator(".player")).toHaveCount(0);
});

test("a single preview uses the same dimensions as a preview in a longer row", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [320, 390, 768, 1100]) {
    await page.setViewportSize({ width, height: 800 });
    const single = await page.locator("#bennett .poster").boundingBox();
    const multiple = await page.locator("#cory .poster").first().boundingBox();
    expect(single!.width).toBeGreaterThan(0);
    expect(single!.width).toBeCloseTo(multiple!.width);
    expect(single!.height).toBeCloseTo(multiple!.height);
  }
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
  const strip = row.locator(".posts");
  await expect(row.locator(".browse")).toBeHidden();
  await expect(row.locator(".poster").nth(2)).toBeInViewport();
  await expect(row.locator(".poster").nth(2)).not.toBeInViewport({
    ratio: 0.5,
  });
  const box = (await strip.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  for (let step = 0; step <= 10; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: step ? "touchMove" : "touchStart",
      touchPoints: [{ x: box.x + 275 - step * 24, y: box.y + 35 }],
    });
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(() => strip.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(120);
  await expect(page.locator(".player")).toHaveCount(0);
  expect(
    await page.locator("#cory .posts").evaluate((el) => el.scrollLeft),
  ).toBe(0);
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
  await page.goto("/?project=fattybagz&demo=2136912556245787118");
  const gallery = page.locator("#fattybagz");
  await expect(gallery.locator(".count")).toHaveText("2 videos");
  await gallery.getByRole("button", { name: "Next video" }).click();
  await expect(gallery.locator(".toolbar")).toContainText("2 / 2");
  await gallery.getByRole("button", { name: "Previous video" }).click();
  await expect(gallery.locator(".toolbar")).toContainText("1 / 2");
  await page.goto("/?project=vrchat&demo=2136286308914061594");
  await expect(page.locator("#vrchat .screen a")).toHaveAttribute(
    "href",
    /2136286308914061594$/,
  );
  await expect(page.locator("#vrchat .poster").first()).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.goto("/?project=vrchat&demo=unknown");
  await expect(page.locator(".player")).toHaveCount(0);
});

test("a single list preserves the projects and doesn't repeat creator demos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/?view=library");
  await expect(
    page.locator("nav,#brickadia-game,#cortex-command-3d"),
  ).toHaveCount(0);
  const row = page.locator("#brickadia");
  await expect(row.locator(".handle")).toHaveText("@brickadiagame");
  await expect(row.locator(".project")).toHaveAttribute(
    "href",
    "https://brickadia.com/",
  );
  expect(await row.locator(".poster").count()).toBeGreaterThan(4);
  await expect(page.locator("#water .handle")).toHaveText("@ProgrammerLin");
  await expect(page.locator("#ue5 .handle")).toHaveText("@bw2012");
  await expect(page.locator("#cortex .project")).toHaveText(
    "Cortex Command 3D",
  );
  await expect(page.locator("#noita .name")).toContainText("Nolla Games");
  await expect(page.locator("#noita .project")).toHaveText("Noita");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("a selected text-only note opens locally without an empty media player", async ({
  page,
}) => {
  await page.goto("/?project=satura");
  const row = page.locator("#satura");
  const note = row.getByRole("button", { name: /Read .*Leaving Unity/ });
  await row.locator(".poster").first().click();
  await note.click();
  await expect(note).toHaveAttribute("aria-expanded", "true");
  await expect(row.locator("blockquote")).toHaveText(
    posts["2134640528381956169"].text,
  );
  await expect(row.locator(".post-link")).toHaveAttribute(
    "href",
    "https://x.com/saturadev/status/2134640528381956169",
  );
  await expect(page.locator(".screen, video, iframe")).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(1);
  await note.click();
  await expect(row.locator(".player")).toHaveCount(0);
  await page.goto("/?project=satura&demo=2134640528381956169");
  await expect(note).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.locator("#kalin .note, #kalin a[href*='2134477684503916836']"),
  ).toHaveCount(0);
});

test("opening a clip shows only that author's original post and expands long text", async ({
  page,
}) => {
  await page
    .context()
    .route("https://x.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "Original post" }),
    );
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/?project=vrchat&demo=2136286308914061594");
  const quote = page.locator("blockquote");
  await expect(quote).toHaveText(posts["2136286308914061594"].text);
  await expect(page.locator("#vrchat .handle")).toHaveText("@Michael_Moroz_");
  await expect(page.locator(".attribution")).toHaveText("Dec 25, 2026");
  await expect(page.locator(".attribution")).toHaveAttribute(
    "href",
    /2136286308914061594$/,
  );
  await page.getByRole("button", { name: /Multiplayer barrel test/ }).click();
  await expect(quote).toHaveText(posts["2136286306468548871"].text);
  const opened = page.waitForEvent("popup");
  await quote.click();
  const original = await opened;
  await expect(original).toHaveURL(
    "https://x.com/Michael_Moroz_/status/2136286306468548871",
  );
  await original.close();
  await page.getByRole("button", { name: /Meteor barrage/ }).click();
  await page.getByRole("button", { name: "Show more" }).click();
  expect(await quote.textContent()).toEqual(posts["2135452310704713982"].text);
  expect(await quote.evaluate((q) => q.scrollHeight === q.clientHeight)).toBe(
    true,
  );
  await expect(page.locator(".post-link")).toHaveAttribute(
    "href",
    "https://x.com/alattanzio/status/2135452310704713982",
  );
  await page.getByRole("button", { name: "Show less" }).click();
  await expect(page.getByRole("button", { name: "Show more" })).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(quote).toHaveCount(0);
});
