import metadata from "./posts.json" with { type: "json" };
import { postId, profile, type Link, type Project } from "./readme.ts";

export type Clip = {
  poster?: string;
  video?: string;
  ultraHD?: string;
  fallback?: string;
  youtube?: string;
};
export type Demo = Link & { text?: string; avatar?: string; items: Clip[] };
const posts: Record<
  string,
  { text: string; avatar: string; items: Clip[] } | undefined
> = metadata;

export function visitOrder(projects: readonly Project[], random = Math.random) {
  function shuffle(group: Project[]) {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    return group;
  }
  return [
    ...shuffle(projects.filter((p) => !p.related)),
    ...shuffle(projects.filter((p) => p.related)),
  ];
}

export function demos(p: Project): Demo[] {
  const result: Demo[] = [];
  for (const link of p.links) {
    const url = new URL(link.url);
    const id = postId(link.url);
    if (id) {
      if (!link.url.startsWith(profile(p) + "/status/")) continue;
      const post = posts[id];
      if (post) result.push({ ...link, ...post });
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
  // Preserve shared image previews when the project gains its first posts.
  if (
    !result.length ||
    (p.image && !result.some((d) => d.items[0]?.poster === p.image))
  ) {
    const source = p.work?.url
      ? { label: p.work.label, url: p.work.url }
      : p.links[0];
    result.push({ ...source, items: p.image ? [{ poster: p.image }] : [] });
  }
  return result;
}

// A shared preview keeps pointing to the same post when earlier demos move.
export function demoId(demo: Demo) {
  return (
    postId(demo.url) ??
    demo.items[0]?.youtube ??
    (demo.items[0]?.video ? "video" : "image")
  );
}
