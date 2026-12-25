export type Link = { label: string; url: string; date?: string };
export type Project = {
  id: string;
  name: string;
  section: "creators" | "library";
  links: Link[];
  image?: string;
};

export function postId(url: string) {
  return /^https:\/\/x\.com\/\w+\/status\/(\d+)$/.exec(url)?.[1];
}

export function profile(p: Project) {
  return p.links.find((l) => /^https:\/\/x\.com\/\w+$/.test(l.url))?.url;
}

function invalid(line: number, problem: string): never {
  throw new Error(`README.md:${line} — ${problem}`);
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

export function parseCatalog(markdown: string): Project[] {
  const lines = markdown.split(/\r?\n/);
  const projects: Project[] = [];
  const ids = new Set<string>();
  const creators = new Set<string>();
  const posts = new Set<string>();
  for (const [heading, section] of [
    ["## Creators", "creators"],
    ["## Games and tools", "library"],
  ] as const) {
    const start = lines.indexOf(heading);
    if (start < 0) invalid(1, `Missing ${heading}`);
    if (start !== lines.lastIndexOf(heading))
      invalid(lines.lastIndexOf(heading) + 1, `Repeated ${heading}`);
    for (let i = start + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^##? /.test(line)) break;
      if (!line.trim()) continue;
      const fail = (message: string) => invalid(i + 1, message);
      const heading =
        /^### <a id="([a-z0-9]+(?:-[a-z0-9]+)*)"><\/a>(.+?) · (\[.+)$/.exec(
          line,
        ) ?? fail("Expected a stable anchor, name and linked credit");
      const [, id, name, creditLink] = heading;
      const credit = parseLink(creditLink, i + 1);
      if (ids.has(id)) fail(`Duplicate project ID ${id}`);
      ids.add(id);
      if (postId(credit.url) || credit.label === "Preview image")
        fail("Link the heading to the creator or project");
      if (section === "creators") {
        if (!credit.label.startsWith("@"))
          fail("Include the creator’s @handle in the heading");
        const key = credit.url.toLowerCase();
        if (creators.has(key))
          fail("Group this creator’s posts under one heading");
        creators.add(key);
        if (
          key.startsWith("https://x.com/") &&
          credit.label !== "@" + credit.url.split("/")[3]
        )
          fail("Handle must match the X profile");
      }
      const project: Project = {
        id,
        name,
        section,
        links: [credit],
      };
      const seen = new Set([credit.url]);
      const statuses: { link: Link; line: number }[] = [];
      while (i + 1 < lines.length && !lines[i + 1].startsWith("#")) {
        const row = lines[++i];
        if (!row.trim() || row.startsWith("[<img ")) continue;
        if (!row.startsWith("- ")) fail("Expected a bullet with source links");
        for (const value of row.slice(2).split(" · ")) {
          const reference = /^\[([^\[\]]+)\]\(#([a-z0-9-]+)\)$/.exec(value);
          if (reference) {
            const [, label, target] = reference;
            if (
              section !== "library" ||
              !projects.some((p) => p.section === "creators" && p.id === target)
            )
              fail("Link to an existing creator anchor from Games and tools");
            if (seen.has("#" + target)) fail("Duplicate link");
            seen.add("#" + target);
            project.links.push({ label, url: "#" + target });
            continue;
          }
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
            statuses.push({ link, line: i + 1 });
          }
          if (
            section === "creators" &&
            /^https:\/\/x\.com\/\w+$/.test(link.url)
          )
            fail("Use the creator’s X profile in the heading");
          project.links.push(link);
        }
      }
      const author = profile(project);
      for (const { link, line } of statuses) {
        if (
          !link.url.startsWith(author + "/status/") &&
          link.label !== "Reply by @" + link.url.split("/")[3]
        )
          invalid(
            line,
            "Post author must match the profile, or label the link ‘Reply by @handle’",
          );
      }
      projects.push(project);
    }
    if (!projects.some((p) => p.section === section))
      invalid(start + 1, `Empty ${heading}`);
  }
  return projects;
}
