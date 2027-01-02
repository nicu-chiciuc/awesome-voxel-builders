import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderPosts, parseCatalog, profile, postId } from "../src/readme.ts";
import { withPreviews } from "../scripts/previews.ts";
import { demoId, demos, visitOrder } from "../src/catalog.ts";
import posts from "../src/posts.json" with { type: "json" };

const markdown = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const projects = parseCatalog(markdown);

const entry = '### <a id="sam"></a>Sam · [@sam](https://x.com/sam)';
const topics = "`Fluids` `Structural collapse`";
const source = '- [Demo](https://x.com/sam/status/123 "Dec 25, 2026")';
const sample = [
  "# Title",
  "## Creators",
  entry,
  topics,
  source,
  '### <a id="sand"></a>Studio · [Sand](https://example.org/)',
  "`Materials`",
  "## Contributing",
  "- Other text",
].join("\r\n");

test("one list accepts profiles and studios with named projects", () => {
  const [creator, game] = parseCatalog(sample);
  assert.equal(creator.name, "Sam");
  assert.deepEqual(creator.topics, ["Fluids", "Structural collapse"]);
  assert.deepEqual(game.topics, ["Materials"]);
  assert.equal(creator.handle.label, "@sam");
  assert.equal(game.name, "Studio");
  assert.equal(game.work.label, "Sand");
  assert.equal(game.handle, undefined);
  assert.deepEqual(creator.links[1], {
    label: "Demo",
    date: "Dec 25, 2026",
    url: "https://x.com/sam/status/123",
  });
  // A missing preview must not produce a tile that goes straight to X.
  assert(!demos(creator).some((d) => postId(d.url)));
  assert.equal(demos(game)[0].url, "https://example.org/");
});

test("projects have one line of up to three distinct, known topics", () => {
  for (const broken of [
    "Fluids",
    "``",
    "`Fluid`",
    "`Fluids` · `Fire`",
    "`Fluids` `Fluids`",
    "`Fluids` `Fire` `Materials` `Rendering`",
  ]) {
    assert.throws(
      () => parseCatalog(sample.replace(topics, broken)),
      /README\.md:4 /,
    );
  }
  assert.throws(
    () => parseCatalog(sample.replace(topics, topics + "\n`Fire`")),
    /README\.md:5 /,
  );
  assert.throws(
    () => parseCatalog(sample.replace("`Materials`", "")),
    /README\.md:6 .*Missing project topics/,
  );
});

test("invalid entries report the README line instead of silently dropping a credit or link", () => {
  for (const broken of [
    entry.replace(" · ", " "),
    entry.replace("https://x.com/sam", "javascript:bad"),
    entry.replace("https://x.com/sam", "https://secret@x.com/sam"),
    entry.replace("@sam", "@someone"),
    entry.replace("@sam", "Sam"),
    entry.split(" · ")[0],
    entry + " · [Again](https://x.com/sam/status/123)",
    "text",
  ])
    assert.throws(
      () => parseCatalog(sample.replace(entry, broken)),
      /README\.md:3 /,
    );
  for (const broken of [
    source.replace("/sam/status", "/someone/status"),
    source.replace("123", "123?tracking=true"),
    source.replace("Dec", "Abc"),
    source + " · [Again](https://x.com/sam/status/123)",
    "unknown text",
  ])
    assert.throws(
      () => parseCatalog(sample.replace(source, broken)),
      /README\.md:5 /,
    );
  assert.throws(
    () => parseCatalog(sample.replace(source, entry)),
    /README\.md:5 .*Duplicate project/,
  );
  assert.throws(
    () =>
      parseCatalog(
        sample.replace(source, entry.replace('id="sam"', 'id="second"')),
      ),
    /README\.md:5 .*Group this creator/,
  );
  assert.throws(
    () => parseCatalog(sample.replace("## Creators", "## Typo")),
    /Missing ## Creators/,
  );
});

test("each group shuffles independently without rewriting the README order", () => {
  const ids = projects.map((p) => p.id);
  const split = projects.findIndex((p) => p.related);
  assert.equal(projects.find((p) => p.id === "brickadia")?.related, false);
  assert.equal(projects.find((p) => p.id === "teardown")?.related, true);
  const order = visitOrder(projects, () => 0);
  assert.deepEqual(
    order.map((p) => p.id),
    [...ids.slice(1, split), ids[0], ...ids.slice(split + 1), ids[split]],
  );
  assert.deepEqual(
    projects.map((p) => p.id),
    ids,
  );
  assert.deepEqual(
    visitOrder(projects, () => 0.999),
    projects,
  );
});

test("a project and handle can share a heading", () => {
  const [withUrl] = parseCatalog(
    sample.replace(entry, entry + " · [Terrain](https://example.net/)"),
  );
  assert.equal(withUrl.work?.url, "https://example.net/");
  assert.equal(withUrl.handle?.url, "https://x.com/sam");
  const [named] = parseCatalog(sample.replace(entry, entry + " · Terrain"));
  assert.equal(named.work?.label, "Terrain");
  assert.equal(named.work?.url, undefined);
  assert.throws(
    () => parseCatalog(sample.replace(source, "- [Demos by @sam](#sam)")),
    /README\.md:5/,
  );
});

test("posts sort newest first inside each creator, with undated links last", () => {
  const earlier = '- [Older](https://x.com/sam/status/100 "Jan 1, 2025")';
  const later = '- [Later](https://x.com/sam/status/124 "Dec 25, 2026")';
  const extras =
    "- [Trailer](https://example.org/clip.mp4) · [Site](https://example.org/)";
  const input = sample.replace(
    source,
    [extras, earlier, source, later].join("\r\n"),
  );
  const [creator, game] = parseCatalog(orderPosts(input));
  assert.deepEqual(
    creator.links.map((l) => l.label),
    ["@sam", "Later", "Demo", "Older", "Trailer", "Site"],
  );
  assert.deepEqual(game, parseCatalog(sample)[1]);
  assert.equal(
    orderPosts(markdown),
    markdown,
    "Run pnpm refresh to sort posts",
  );
});

test("each cached post belongs to one creator and media stays on the original hosts", () => {
  const linked = new Set();
  for (const p of projects) {
    const entries = demos(p);
    assert(entries.length);
    assert.equal(new Set(entries.map((d) => d.url)).size, entries.length);
    const videos = entries.map((d) => d.items[0]?.video).filter(Boolean);
    assert.equal(
      new Set(videos).size,
      videos.length,
      p.name + " repeats a video",
    );
    for (const demo of entries) {
      assert(p.links.some((l) => l.url === demo.url));
      if (!demo.avatar) continue;
      assert(demo.url.startsWith(profile(p) + "/status/"));
      const id = postId(demo.url)!;
      assert.equal(demo.text, posts[id].text);
      if (!demo.items.length) {
        assert.match(demo.label, /^Note — .+/);
        assert(demo.text?.trim());
      }
      linked.add(id);
      for (const item of demo.items) {
        assert.match(item.poster!, /^https:\/\/pbs\.twimg\.com\//);
        for (const src of [item.video, item.fallback, item.ultraHD]) {
          if (src) assert.match(src, /^https:\/\/video\.twimg\.com\/.+\.mp4/);
        }
      }
    }
  }
  assert.deepEqual(linked, new Set(Object.keys(posts)));
});

test("each post has one preview even when it contains a gallery", () => {
  const byId = (id: string) => demos(projects.find((p) => p.id === id)!);
  const jovan = byId("jovan");
  assert.equal(
    jovan.find((d) => demoId(d) === "2135507582018003154")?.items.length,
    20,
  );
  assert.equal(new Set(jovan.map(demoId)).size, jovan.length);
  assert(!byId("cory").some((d) => d.url.includes("/Data01/")));
  assert.match(byId("vrchat")[0].items[0].video!, /x1080\//);
  assert.match(
    jovan.find((d) => d.label === "Colored light")!.items[0].ultraHD!,
    /x2160\//,
  );
  assert(byId("lay-of-the-land").some((d) => demoId(d) === "image"));
  assert.deepEqual(byId("veloren").map(demoId), ["video"]);
});

test("refresh previews the first four illustrated demos without dropping later sources", () => {
  const withoutImages = markdown.replace(/^\[<img .+\r?\n\r?\n/gm, "");
  assert.deepEqual(parseCatalog(withoutImages), projects);
  assert.equal(
    withPreviews(withoutImages),
    markdown,
    "Run pnpm refresh to update previews",
  );
  assert.equal(withPreviews(markdown), markdown);
  const widths = [...markdown.matchAll(/<img [^>]*width="([^"]+)"/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(new Set(widths), new Set(["158"]));
  const keys = [...markdown.matchAll(/\[<img [^>]+>\]\(([^)]+)\)/g)].map(
    (m) => {
      const url = new URL(m[1]);
      assert.equal(url.origin, "https://voxel.tsx.md");
      return [url.searchParams.get("project"), url.searchParams.get("demo")];
    },
  );
  assert.deepEqual(
    keys,
    projects.flatMap((p) =>
      demos(p)
        .filter((d) => d.items[0]?.poster)
        .slice(0, 4)
        .map((d) => [p.id, demoId(d)]),
    ),
  );
  assert.equal(new Set(keys.map((key) => key.join("/"))).size, keys.length);
});
