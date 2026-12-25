import projects from "./projects.json" with { type: "json" };

export { projects };
export type Project = (typeof projects)[number];
export type Link = Project["links"][number];
export const types = ["Game", "Engine & tool", "Experiment", "Related"];
export const topics = [...new Set(projects.flatMap((p) => p.tags))].sort();

export function video(url: string) {
  const u = new URL(url);
  if (u.hostname === "x.com") {
    const id = u.pathname.match(/^\/\w+\/status\/(\d+)$/)?.[1];
    if (id) return { source: "X", id };
  }
  if (u.hostname === "www.youtube.com") {
    const id = u.pathname.startsWith("/shorts/")
      ? u.pathname.split("/")[2]
      : u.searchParams.get("v");
    if (id && /^[\w-]{11}$/.test(id)) return { source: "YouTube", id };
  }
  if (u.pathname.endsWith(".mp4")) return { source: "Video", id: url };
}

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export function matches(p: Project, search: string) {
  const haystack = norm(
    [
      p.name,
      p.builder,
      p.description,
      p.type,
      ...p.tags,
      ...p.links.flatMap((l) => [l.url, l.label]),
    ].join(" "),
  );
  return norm(search)
    .replace(/^@/, "")
    .trim()
    .split(/\s+/)
    .every((s) => haystack.includes(s));
}

// Keep the direction of a creator's reference, even when browsing backwards.
function reason(p: Project, other: Project) {
  if (p.builder === other.builder) return "Same builder";
  if (p.inspiredBy?.includes(other.id)) return "Inspiration for " + p.name;
  if (other.inspiredBy?.includes(p.id)) return "Inspired by " + p.name;
}

export function connections(p: Project) {
  return projects
    .filter((x) => x !== p)
    .map((other) => ({
      other,
      reason: reason(p, other),
      shared: p.tags.filter((t) => other.tags.includes(t)),
    }))
    .filter((x) => x.shared.length || x.reason)
    .sort(
      (a, b) =>
        Number(Boolean(b.reason)) - Number(Boolean(a.reason)) ||
        b.shared.length - a.shared.length,
    );
}

export function shuffle<T>(items: T[]) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
