import test from "node:test";
import assert from "node:assert/strict";
import {
  projects,
  types,
  matches,
  video,
  connections,
  shuffle,
} from "../src/catalog.ts";

test("every contribution has a unique address, attribution, topics and secure public sources", () => {
  const ids = new Set();
  for (const p of projects) {
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert(!ids.has(p.id));
    ids.add(p.id);
    assert(
      p.name &&
        p.builder &&
        p.description &&
        types.includes(p.type) &&
        p.tags.length &&
        p.links.length,
    );
    assert.equal(new Set(p.tags).size, p.tags.length);
    assert.equal(new Set(p.links.map((l) => l.url)).size, p.links.length);
    for (const link of p.links) {
      assert(link.label.trim());
      const url = new URL(link.url);
      assert.equal(url.protocol, "https:");
      assert(!url.username && !url.password);
      if (url.pathname.includes("/status/"))
        assert.equal(video(link.url)?.source, "X");
    }
    if (p.image) assert.equal(new URL(p.image).protocol, "https:");
  }
});
test("only posts and videos become players", () => {
  assert.equal(video("https://x.com/jj3maj"), undefined);
  assert.equal(video("https://www.youtube.com/channel/abc"), undefined);
  assert.equal(
    video("https://www.youtube.com/shorts/0jq9tyD3_-k")?.id,
    "0jq9tyD3_-k",
  );
  assert.equal(
    video("https://x.com/idobbins/status/2131884555707863115")?.id,
    "2131884555707863115",
  );
});
test("matching ignores case and accents, and accepts social handles", () => {
  const p = projects.find((p) => p.id === "jovan")!;
  assert(matches(p, "JOVANOVIC glass"));
  assert(matches(p, "@jj3maj"));
});
test("connections explain a shared topic or creator and exclude self", () => {
  for (const p of projects)
    for (const { other, shared } of connections(p)) {
      assert.notEqual(p, other);
      assert(other.builder === p.builder || shared.length > 0);
      for (const tag of shared)
        assert(other.tags.includes(tag) && p.tags.includes(tag));
    }
  assert.deepEqual(
    shuffle(projects)
      .map((p) => p.id)
      .sort(),
    projects.map((p) => p.id).sort(),
  );
});
