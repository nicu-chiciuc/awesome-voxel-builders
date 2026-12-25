import { demoId, demos } from "../src/catalog.ts";
import { parseCatalog, type Project } from "../src/readme.ts";

function escapeAttribute(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function thumbnails(p: Project) {
  const items = demos(p).filter((d) => d.items[0]?.poster);
  const width =
    items.length === 1
      ? 288
      : items.length === 2
        ? "47%"
        : items.length === 3
          ? "32%"
          : 158;
  return items
    .map((demo, i) => {
      const clip = demo.items[0];
      const poster = clip
        .poster!.replace(/\?name=(medium|large)$/, "?name=small")
        .replace("/hqdefault.jpg", "/mqdefault.jpg");
      const url = new URL("https://voxel.tsx.md/");
      url.searchParams.set("project", p.id);
      url.searchParams.set("demo", demoId(demo));
      const action = clip.video || clip.youtube ? "Watch" : "View";
      const alt = escapeAttribute(
        `${action} ${p.name} · ${demo.label}${items.length > 1 ? " (" + (i + 1) + ")" : ""}`,
      );
      return `[<img src="${escapeAttribute(poster)}" width="${width}" alt="${alt}">](${url.href})`;
    })
    .join(" ");
}

// Only rewrite the image paragraph immediately following a catalog heading.
export function withPreviews(markdown: string) {
  const projects = new Map(parseCatalog(markdown).map((p) => [p.id, p]));
  return markdown.replace(
    /^(### \[.+?\]\(https:\/\/voxel\.tsx\.md\/\?project=([a-z0-9-]+)\).*)(?:\r?\n(?:\r?\n\[<img .*)+)?/gm,
    (match, heading, id) => {
      const project = projects.get(id);
      if (!project) return match;
      const previews = thumbnails(project);
      return previews ? heading + "\n\n" + previews : heading;
    },
  );
}
