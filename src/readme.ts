export type Link = { label: string; url: string };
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
  const match = /^\[([^\[\]]+)\]\((https:\/\/[^\s()\\]+)\)$/.exec(text);
  if (!match || !match[1].trim() || !URL.canParse(match[2]))
    invalid(line, "Expected [label](https://…) links separated by ‘ · ’");
  const [, label, url] = match;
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
  return { label, url };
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
      if (!line.startsWith("- ")) fail("Expected one bullet per entry");
      const [page, credit, ...rest] = line
        .slice(2)
        .split(" · ")
        .map((s) => parseLink(s, i + 1));
      const id =
        /^https:\/\/voxel\.tsx\.md\/\?project=([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(
          page.url,
        )?.[1] ??
        fail("First link must point to https://voxel.tsx.md/?project=your-id");
      if (ids.has(id)) fail(`Duplicate project ID ${id}`);
      ids.add(id);
      if (!credit || postId(credit.url) || credit.label === "Preview image")
        fail("Second link must credit the creator or project");
      if (section === "creators") {
        const key = credit.url.toLowerCase();
        if (creators.has(key)) fail("Group this creator’s posts on one line");
        creators.add(key);
        if (
          key.startsWith("https://x.com/") &&
          credit.label !== "@" + credit.url.split("/")[3]
        )
          fail("Handle must match the X profile");
      }
      const links = [credit, ...rest];
      if (new Set(links.map((l) => l.url)).size !== links.length)
        fail("Duplicate link");
      const images = rest.filter((l) => l.label === "Preview image");
      if (images.length > 1) fail("Use one preview image");
      const project: Project = {
        id,
        section,
        name: page.label,
        links: links.filter((l) => l.label !== "Preview image"),
        image: images[0]?.url,
      };
      const author = profile(project);
      if (author && section === "creators" && author !== credit.url)
        fail("Use the creator’s X profile as the second link");
      for (const link of rest) {
        const status = postId(link.url);
        if (!status) continue;
        if (posts.has(status)) fail(`Duplicate post ${status}`);
        posts.add(status);
        if (
          !link.url.startsWith(author + "/status/") &&
          link.label !== "Reply by @" + link.url.split("/")[3]
        )
          fail(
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
