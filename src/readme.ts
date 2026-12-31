const topics = [
  "Animation",
  "Creatures",
  "Destruction",
  "Fire",
  "Fluids",
  "Materials",
  "Multiplayer",
  "Object physics",
  "Rendering",
  "Sculpting",
  "Structural collapse",
  "Terrain editing",
  "Tools",
  "Vegetation",
  "Vehicles",
  "World generation",
] as const;

export type Topic = (typeof topics)[number];
export type Link = { label: string; url: string; date?: string };
export type Project = {
  id: string;
  name: string;
  topics: Topic[];
  related: boolean;
  handle?: Link;
  work?: { label: string; url?: string };
  links: Link[];
  image?: string;
};

export function postId(url: string) {
  return /^https:\/\/x\.com\/\w+\/status\/(\d+)$/.exec(url)?.[1];
}

export function profile(p: Project) {
  return p.handle?.url.startsWith("https://x.com/") ? p.handle.url : undefined;
}

function invalid(line: number, problem: string): never {
  throw new Error(`README.md:${line} — ${problem}`);
}

function parseTopics(row: string, line: number): Topic[] {
  const match = /^\*(.+)\*$/.exec(row);
  if (!match)
    invalid(line, "Expected a topic line such as *Destruction · Fluids*");
  const labels = match[1].split(" · ");
  if (labels.length > 3) invalid(line, "Choose at most three topics");
  if (new Set(labels).size !== labels.length) invalid(line, "Duplicate topic");
  return labels.map(
    (label) =>
      topics.find((topic) => topic === label) ??
      invalid(line, "Unknown topic " + label),
  );
}

function parseLink(text: string, line: number): Link {
  const match =
    /^\[([^\[\]]+)\]\((https:\/\/[^\s()\\"]+)(?: "([A-Z][a-z]{2} \d{1,2}, \d{4})")?\)$/.exec(
      text,
    );
  if (!match || !match[1].trim() || !URL.canParse(match[2]))
    invalid(line, "Expected [label](https://…) links separated by ‘ · ’");
  const [, label, url, date] = match;
  if (date && (!postId(url) || Number.isNaN(Date.parse(date))))
    invalid(line, "Use a post date such as Dec 25, 2026");
  const parsed = new URL(url);
  if (parsed.username || parsed.password)
    invalid(line, "Use a public URL without credentials");
  if (
    parsed.hostname === "x.com" &&
    !/^https:\/\/x\.com\/\w+$/.test(url) &&
    !postId(url)
  )
    invalid(
      line,
      "Use an X profile or a canonical https://x.com/handle/status/id URL",
    );
  return date ? { label, url, date } : { label, url };
}

// Keep each creator's bullet sizes and the relative order of undated links.
export function orderPosts(markdown: string) {
  const newline = markdown.includes("\r\n") ? "\r\n" : "\n";
  const lines = markdown.split(newline);
  const start = lines.indexOf("## Creators");
  if (start < 0) return markdown;
  let sources: { raw: string; date: number; id: bigint }[] = [];
  const bullets = new Map<number, number>();
  function flush() {
    sources.sort((a, b) => b.date - a.date || Number(b.id - a.id));
    let offset = 0;
    for (const [line, count] of bullets) {
      lines[line] =
        "- " +
        sources
          .slice(offset, offset + count)
          .map((s) => s.raw)
          .join(" · ");
      offset += count;
    }
    sources = [];
    bullets.clear();
  }
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##? /.test(line)) break;
    if (line.startsWith("### ")) flush();
    if (!line.startsWith("- ")) continue;
    const values = line.slice(2).split(" · ");
    bullets.set(i, values.length);
    for (const raw of values) {
      const { date, url } = parseLink(raw, i + 1);
      sources.push({
        raw,
        date: date ? Date.parse(date + " UTC") : -Infinity,
        // X IDs increase in publication order, including within one day.
        id: date ? BigInt(postId(url)!) : 0n,
      });
    }
  }
  flush();
  return lines.join(newline);
}

const divider = "<!-- Established games and related work -->";

export function parseCatalog(markdown: string): Project[] {
  const lines = markdown.split(/\r?\n/);
  const projects: Project[] = [];
  const ids = new Set<string>();
  const creators = new Set<string>();
  const posts = new Set<string>();
  let related = false;
  const start = lines.indexOf("## Creators");
  if (start < 0) invalid(1, "Missing ## Creators");
  if (start !== lines.lastIndexOf("## Creators"))
    invalid(lines.lastIndexOf("## Creators") + 1, "Repeated ## Creators");

  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##? /.test(line)) break;
    if (!line.trim()) continue;
    const fail = (message: string) => invalid(i + 1, message);
    if (line === divider) {
      if (related) fail("Repeated creator group divider");
      related = true;
      continue;
    }
    const heading =
      /^### <a id="([a-z0-9]+(?:-[a-z0-9]+)*)"><\/a>(.+?) · (\[.+)$/.exec(
        line,
      ) ??
      fail(
        "Expected a stable anchor, creator name and profile or project link",
      );
    const [, id, name, credits] = heading;
    if (ids.has(id)) fail("Duplicate project ID " + id);
    ids.add(id);
    const fields = credits.split(" · ");
    const first = parseLink(fields[0], i + 1);
    const handle = first.label.startsWith("@") ? first : undefined;
    const title = fields[1];
    if (fields.length > 2 || (title && !handle) || title === "")
      fail("Use one linked handle and an optional project, or just a project");
    let work: Project["work"] = handle ? undefined : first;
    if (title)
      work = title.startsWith("[") ? parseLink(title, i + 1) : { label: title };
    const links = [first];
    if (handle && work?.url) links.push({ label: work.label, url: work.url });
    if (
      work?.label.startsWith("@") ||
      links.some((l) => postId(l.url) || l.label === "Preview image")
    )
      fail("Link the heading to the creator or project");
    if (
      first.url.startsWith("https://x.com/") &&
      handle?.label !== "@" + first.url.split("/")[3]
    )
      fail("Handle must match the X profile");
    const key = links[0].url.toLowerCase();
    if (creators.has(key)) fail("Group this creator’s posts under one heading");
    creators.add(key);
    const headingLine = i + 1;
    const project: Project = {
      id,
      name,
      topics: [],
      related,
      handle,
      work,
      links,
    };
    const seen = new Set(links.map((l) => l.url));
    if (seen.size !== links.length) fail("Duplicate link");
    const author = profile(project);
    while (
      i + 1 < lines.length &&
      !lines[i + 1].startsWith("#") &&
      lines[i + 1] !== divider
    ) {
      const row = lines[++i];
      if (!row.trim() || row.startsWith("[<img ")) continue;
      if (!project.topics.length) {
        project.topics = parseTopics(row, i + 1);
        continue;
      }
      if (!row.startsWith("- ")) fail("Expected a bullet with source links");
      for (const value of row.slice(2).split(" · ")) {
        const link = parseLink(value, i + 1);
        if (seen.has(link.url)) fail("Duplicate link");
        seen.add(link.url);
        if (link.label === "Preview image") {
          if (project.image) fail("Use one preview image");
          project.image = link.url;
          continue;
        }
        const status = postId(link.url);
        if (status) {
          if (posts.has(status)) fail("Duplicate post " + status);
          posts.add(status);
          if (
            !link.url.startsWith(author + "/status/") &&
            link.label !== "Reply by @" + link.url.split("/")[3]
          )
            fail(
              "Post author must match the profile, or label the link ‘Reply by @handle’",
            );
        } else if (link.url.startsWith("https://x.com/")) {
          fail("Use the creator’s X profile in the heading");
        }
        project.links.push(link);
      }
    }
    if (!project.topics.length) invalid(headingLine, "Missing project topics");
    projects.push(project);
  }
  if (!projects.length) invalid(start + 1, "Empty ## Creators");
  return projects;
}
