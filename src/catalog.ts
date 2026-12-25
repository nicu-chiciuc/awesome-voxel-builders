import metadata from "./posts.json" with { type: "json" };
import { postId, profile, type Link, type Project } from "./readme.ts";

export type Clip = {
  poster?: string;
  video?: string;
  ultraHD?: string;
  fallback?: string;
  youtube?: string;
};
export type Demo = Link & { avatar?: string; items: Clip[] };
const posts: Record<string, { avatar: string; items: Clip[] } | undefined> =
  metadata;

export function demos(p: Project): Demo[] {
  const result: Demo[] = [];
  for (const link of p.links) {
    if (link.url.startsWith("#")) continue;
    const url = new URL(link.url);
    const id = postId(link.url);
    if (id) {
      if (!link.url.startsWith(profile(p) + "/status/")) continue;
      result.push({ ...link, items: [], ...posts[id] });
    } else if (url.hostname === "www.youtube.com") {
      const youtube = url.pathname.startsWith("/shorts/")
        ? url.pathname.split("/")[2]
        : url.searchParams.get("v");
      if (youtube && /^[\w-]{11}$/.test(youtube))
        result.push({
          ...link,
          items: [
            {
              youtube,
              poster: "https://i.ytimg.com/vi/" + youtube + "/hqdefault.jpg",
            },
          ],
        });
    } else if (url.pathname.endsWith(".mp4")) {
      result.push({ ...link, items: [{ video: link.url, poster: p.image }] });
    }
  }
  if (result.length) return result;
  if (p.links.some((l) => l.url.startsWith("#")))
    return p.links.slice(1).map((link) => ({ ...link, items: [] }));
  const source =
    p.section === "creators" && p.image
      ? (p.links.find((l, i) => i > 0 && !postId(l.url)) ?? p.links[0])
      : p.links[0];
  return [{ ...source, items: p.image ? [{ poster: p.image }] : [] }];
}

// A shared preview keeps pointing to the same post when earlier demos move.
export function demoId(demo: Demo) {
  return (
    postId(demo.url) ??
    demo.items[0]?.youtube ??
    (demo.items[0]?.video ? "video" : "image")
  );
}
