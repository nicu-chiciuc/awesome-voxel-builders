import projects from "./projects.json" with { type: "json" };
import metadata from "./posts.json" with { type: "json" };

export { projects };
export type Project = (typeof projects)[number];
type Link = Project["links"][number];
export type Demo = Link & {
  poster?: string;
  video?: string;
  youtube?: string;
  avatar?: string;
};
const posts: Record<
  string,
  { avatar: string; items: { poster: string; video?: string }[] }
> = metadata;

export function profile(p: Project) {
  return p.links.find((l) => /^https:\/\/x\.com\/\w+$/.test(l.url))?.url;
}

export function demos(p: Project): Demo[] {
  const result: Demo[] = [];
  for (const link of p.links) {
    const url = new URL(link.url);
    const id =
      url.hostname === "x.com" &&
      url.pathname.match(/^\/\w+\/status\/(\d+)$/)?.[1];
    if (id && posts[id]) {
      const { avatar, items } = posts[id];
      result.push(...items.map((item) => ({ ...link, ...item, avatar })));
    } else if (url.hostname === "www.youtube.com") {
      const youtube = url.pathname.startsWith("/shorts/")
        ? url.pathname.split("/")[2]
        : url.searchParams.get("v");
      if (youtube && /^[\w-]{11}$/.test(youtube))
        result.push({
          ...link,
          youtube,
          poster: "https://i.ytimg.com/vi/" + youtube + "/hqdefault.jpg",
        });
    } else if (url.pathname.endsWith(".mp4")) {
      result.push({ ...link, video: link.url, poster: p.image });
    }
  }
  if (result.length) return result;
  const source = p.links.find((l) => l.url.includes("/status/")) ?? p.links[0];
  return [p.image ? { ...source, poster: p.image } : source];
}
