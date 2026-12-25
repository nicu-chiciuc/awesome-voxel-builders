import test from "node:test";
import assert from "node:assert/strict";
import { projects, demos, profile } from "../src/catalog.ts";
import posts from "../src/posts.json" with { type: "json" };

test("entries have stable IDs, clear credits and secure public sources", () => {
  const ids = new Set();
  for (const p of projects) {
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert(!ids.has(p.id));
    ids.add(p.id);
    assert(p.builder && p.name && p.links.length);
    assert(["creators", "library"].includes(p.section));
    assert.equal(new Set(p.links.map((l) => l.url)).size, p.links.length);
    for (const l of p.links) {
      const u = new URL(l.url);
      assert(u.protocol === "https:" && !u.username && !u.password);
      if (u.hostname === "x.com" && u.pathname.includes("/status/"))
        assert.equal(l.label, "Original post");
    }
    if (p.section === "creators" && profile(p))
      assert.equal(p.links[0].url, profile(p));
  }
});
test("images and videos point to the credit and source for that specific demo", () => {
  const linked = new Set();
  for (const p of projects) {
    const clips = demos(p);
    assert(clips.length > 0);
    for (const clip of clips) {
      assert(p.links.some((l) => l.url === clip.url));
      if (clip.avatar) {
        assert(clip.url.startsWith(profile(p) + "/status/"));
        linked.add(clip.url.split("/").at(-1));
        assert.match(clip.poster!, /^https:\/\/pbs\.twimg\.com\//);
        if (clip.video)
          assert.match(clip.video, /^https:\/\/video\.twimg\.com\/.+\.mp4/);
      }
    }
  }
  assert.deepEqual(linked, new Set(Object.keys(posts)));
});
test("a text-only submission still links out when it has no playable demo", () => {
  const link = {
    label: "Original post",
    url: "https://x.com/kalin_t/status/2134477684503916836",
  };
  assert.deepEqual(demos({ ...projects[0], links: [link] }), [link]);
});
