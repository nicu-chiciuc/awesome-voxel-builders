// Resolve public post links during catalog maintenance. The site never calls
// a lookup service on behalf of visitors or stores copies of creators' media.
import { readFile, writeFile } from "node:fs/promises";
import {
  orderPosts,
  parseCatalog,
  postId,
  profile,
  type Link,
} from "../src/readme.ts";

const readme = new URL("../README.md", import.meta.url);
const projects = parseCatalog(orderPosts(await readFile(readme, "utf8")));

type Item = {
  type: string;
  url: string;
  thumbnail_url?: string;
  formats?: { url: string; codec: string; bitrate: number }[];
};
type Post = { text: string; handle: string; profile: string; media: Item[] };
type Clip = {
  poster: string;
  video?: string;
  ultraHD?: string;
  fallback?: string;
};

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
  const videos = (item.formats ?? [])
    .filter((f) => f.codec === "h264")
    .sort((a, b) => b.bitrate - a.bitrate);
  const upTo = (height: number) =>
    videos.find((f) => Number(f.url.match(/\d+x(\d+)\//)?.[1]) <= height);
  const mp4 = upTo(1080) ?? videos[0];
  if (!item.thumbnail_url || !mp4)
    throw new Error("Missing video or thumbnail");
  const poster = cdn(item.thumbnail_url, "pbs.twimg.com");
  poster.searchParams.set("name", "medium");
  const lower = upTo(720);
  return {
    poster: poster.href,
    video: cdn(mp4.url, "video.twimg.com").href,
    ultraHD:
      videos[0] !== mp4
        ? cdn(videos[0].url, "video.twimg.com").href
        : undefined,
    fallback:
      lower && lower !== mp4
        ? cdn(lower.url, "video.twimg.com").href
        : undefined,
  };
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
    text: tweet.text ?? "",
    handle: tweet.author.screen_name,
    profile: tweet.author.avatar_url,
    media: tweet.media?.all ?? [],
  };
}
async function resolvePost({ url, label }: Link) {
  const link = new URL(url);
  const post = await lookup(link);
  if (post.handle.toLowerCase() !== link.pathname.split("/")[1].toLowerCase())
    throw new Error("Check credit for " + url);
  if (!post.media.length && !(label.startsWith("Note — ") && post.text.trim()))
    return;
  const host = post.profile.startsWith(
    "https://abs.twimg.com/sticky/default_profile_images/",
  )
    ? "abs.twimg.com"
    : "pbs.twimg.com";
  return {
    text: post.text,
    avatar: cdn(post.profile, host).href,
    items: post.media.map(resolve),
  };
}

const sources = projects.flatMap((project) =>
  project.links.filter(
    ({ url }) => postId(url) && url.startsWith(profile(project) + "/status/"),
  ),
);
// Limit concurrent lookups and keep the cache in README order.
const data: Record<string, Awaited<ReturnType<typeof resolvePost>>> = {};
const batchSize = 3;
for (let i = 0; i < sources.length; i += batchSize) {
  const batch = sources.slice(i, i + batchSize);
  const posts = await Promise.all(batch.map(resolvePost));
  batch.forEach(({ url }, j) => {
    data[postId(url)!] = posts[j];
  });
}
await writeFile(
  new URL("../src/posts.json", import.meta.url),
  JSON.stringify(data, null, 2) + "\n",
);

// Import after writing so the preview links use the newly resolved media.
const { withPreviews } = await import("./previews.ts");
const markdown = orderPosts(await readFile(readme, "utf8"));
await writeFile(readme, withPreviews(markdown));
