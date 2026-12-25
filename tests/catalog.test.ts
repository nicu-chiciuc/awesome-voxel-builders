import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCatalog, profile, postId } from "../src/readme.ts";
import { demos } from "../src/catalog.ts";
import posts from "../src/posts.json" with { type: "json" };

const markdown = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const projects = parseCatalog(markdown);

const entry =
  "- [Sam](https://voxel.tsx.md/?project=sam) · [@sam](https://x.com/sam) · [Demo](https://x.com/sam/status/123)";
const sample = [
  "# Title",
  "## Creators",
  entry,
  "## Games and tools",
  "- [Sand](https://voxel.tsx.md/?project=sand) · [Studio](https://example.org/)",
  "## Contributing",
  "- Other text",
].join("\r\n");

test("ordinary Markdown outside the two lists is ignored", () => {
  const [creator, game] = parseCatalog(sample);
  assert.equal(creator.name, "Sam");
  assert.equal(creator.section, "creators");
  assert.equal(game.section, "library");
  assert.deepEqual(demos(creator), [
    { label: "Demo", url: "https://x.com/sam/status/123", items: [] },
  ]);
  assert.equal(demos(game)[0].url, "https://example.org/");
});

test("invalid entries report the README line instead of silently dropping a credit or link", () => {
  for (const broken of [
    entry.replace(" · ", " "),
    entry.replace("https://x.com/sam", "javascript:bad"),
    entry.replace("https://x.com/sam", "https://secret@x.com/sam"),
    entry.replace("@sam", "@someone"),
    entry.replace("/sam/status", "/someone/status"),
    entry.replace("123", "123?tracking=true"),
    entry.split(" · ")[0],
    entry + " · [Again](https://x.com/sam/status/123)",
    "text",
  ])
    assert.throws(
      () => parseCatalog(sample.replace(entry, broken)),
      /README\.md:3 /,
    );
  assert.throws(
    () => parseCatalog(sample.replace(entry, entry + "\n" + entry)),
    /README\.md:4 .*Duplicate project/,
  );
  assert.throws(
    () =>
      parseCatalog(
        sample.replace(entry, entry + "\n" + entry.replace("=sam", "=second")),
      ),
    /README\.md:4 .*Group this creator/,
  );
  assert.throws(
    () => parseCatalog(sample.replace("## Creators", "## Typo")),
    /Missing ## Creators/,
  );
});

test("each cached post belongs to one creator and media stays on the original hosts", () => {
  const linked = new Set();
  for (const p of projects) {
    const entries = demos(p);
    assert(entries.length);
    assert.equal(new Set(entries.map((d) => d.url)).size, entries.length);
    for (const demo of entries) {
      assert(p.links.some((l) => l.url === demo.url));
      if (!demo.avatar) continue;
      assert(demo.url.startsWith(profile(p) + "/status/"));
      linked.add(postId(demo.url));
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
  assert.deepEqual(
    byId("jovan").map((d) => d.items.length),
    [1, 20, 1, 1],
  );
  assert(!byId("cory").some((d) => d.url.includes("/Data01/")));
  assert.match(byId("vrchat")[0].items[0].video!, /x1080\//);
  assert.match(byId("jovan")[0].items[0].ultraHD!, /x2160\//);
});
