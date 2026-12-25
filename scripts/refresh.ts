// Resolve public post links during catalog maintenance. The site never calls
// a lookup service on behalf of visitors or stores copies of creators' media.
import { writeFile } from "node:fs/promises";
import projects from "../src/projects.json" with { type: "json" };

type Item = {
  type: string;
  url: string;
  thumbnail_url?: string;
  formats?: { url: string; codec: string; bitrate: number }[];
};
type Post = { handle: string; profile: string; media: Item[] };
type Clip = { poster: string; video?: string };

function cdn(url: string, host: string) {
  const parsed = new URL(url);
  if (parsed.origin !== "https://" + host)
    throw new Error("Unexpected media host");
  return parsed;
}
function resolve(item: Item): Clip {
  if (item.type === "photo") {
    const photo = cdn(item.url, "pbs.twimg.com");
    photo.searchParams.set("name", "large");
    return { poster: photo.href };
  }
  const videos = item.formats
    ?.filter((f) => f.codec === "h264")
    .sort((a, b) => a.bitrate - b.bitrate);
  const mp4 = videos?.find((f) => f.url.includes("x720/")) ?? videos?.at(-1);
  if (!item.thumbnail_url || !mp4)
    throw new Error("Missing video or thumbnail");
  const poster = cdn(item.thumbnail_url, "pbs.twimg.com");
  poster.searchParams.set("name", "small");
  return { poster: poster.href, video: cdn(mp4.url, "video.twimg.com").href };
}
async function lookup(url: URL): Promise<Post> {
  const response = await fetch("https://api.fxtwitter.com" + url.pathname, {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new Error(
      "Post lookup failed: " + url.href + " (" + response.status + ")",
    );
  const { tweet } = await response.json();
  if (tweet?.id !== url.pathname.split("/").pop())
    throw new Error("Unexpected post for " + url);
  return {
    handle: tweet.author.screen_name,
    profile: tweet.author.avatar_url,
    media: tweet.media?.all ?? [],
  };
}
const data: Record<string, { avatar: string; items: Clip[] }> = {};
for (const project of projects) {
  for (const { url } of project.links) {
    const link = new URL(url);
    const id =
      link.hostname === "x.com" &&
      link.pathname.match(/^\/\w+\/status\/(\d+)$/)?.[1];
    if (!id) continue;
    const post = await lookup(link);
    if (post.handle.toLowerCase() !== link.pathname.split("/")[1].toLowerCase())
      throw new Error("Check credit for " + url);
    if (post.media.length)
      data[id] = {
        avatar: cdn(
          post.profile,
          post.profile.startsWith(
            "https://abs.twimg.com/sticky/default_profile_images/",
          )
            ? "abs.twimg.com"
            : "pbs.twimg.com",
        ).href,
        items: post.media.map(resolve),
      };
  }
}
await writeFile(
  new URL("../src/posts.json", import.meta.url),
  JSON.stringify(data, null, 2) + "\n",
);
