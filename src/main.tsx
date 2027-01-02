import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { render } from "solid-js/web";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from "lucide-solid";
import "@fontsource-variable/dm-sans";
import "./style.css";
import projects from "../README.md";
import { postId, type Project } from "./readme.ts";
import { demoId, demos, visitOrder, type Demo, type Clip } from "./catalog.ts";

const repository = "https://github.com/nicu-chiciuc/awesome-voxel-builders";
const voxelSandboxes = "https://x.com/i/lists/2137281697548841030";
const params = new URLSearchParams(location.search);
const linked = projects.find((p) => p.id === params.get("project"));
const list = visitOrder(projects).map((project) => ({
  project,
  items: demos(project),
}));
const requested = list
  .find((row) => row.project === linked)
  ?.items.find(
    (d) => (d.items.length || d.text) && demoId(d) === params.get("demo"),
  );
const [opened, setOpened] = createSignal<Demo | undefined>(requested);
const year = new Date().getFullYear();

function Media(props: { clip: Clip; demo: Demo }) {
  const clip = props.clip;
  const sources = [
    matchMedia("(min-width: 1024px)").matches && clip.ultraHD,
    clip.video,
    clip.fallback,
  ].filter((url): url is string => !!url);
  const [index, setIndex] = createSignal(0);
  const [failed, setFailed] = createSignal(false);
  if (clip.youtube)
    return (
      <iframe
        title={props.demo.label}
        src={
          "https://www.youtube-nocookie.com/embed/" +
          clip.youtube +
          "?autoplay=1&rel=0"
        }
        referrerpolicy="strict-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
      />
    );
  return (
    <Show
      when={!failed()}
      fallback={
        <a href={props.demo.url} target="_blank" rel="noreferrer">
          Open original ↗
        </a>
      }
    >
      {clip.video ? (
        <video
          src={sources[index()]}
          aria-label={props.demo.label}
          muted={props.demo === requested}
          autoplay
          controls
          playsinline
          onError={() =>
            index() + 1 < sources.length
              ? setIndex(index() + 1)
              : setFailed(true)
          }
        />
      ) : (
        <img
          src={clip.poster}
          alt={props.demo.label}
          onError={() => setFailed(true)}
        />
      )}
    </Show>
  );
}

function PostText(props: { demo: Demo }) {
  const [expanded, setExpanded] = createSignal(false);
  const [long, setLong] = createSignal(false);
  let quote!: HTMLQuoteElement;
  onMount(() => {
    const measure = () => {
      if (!expanded()) setLong(quote.scrollHeight > quote.clientHeight + 1);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(quote);
    onCleanup(() => resize.disconnect());
  });
  return (
    <div class="post-text">
      <a
        class="post-link"
        href={props.demo.url}
        target="_blank"
        rel="noreferrer"
      >
        <blockquote
          ref={quote}
          cite={props.demo.url}
          dir="auto"
          classList={{ short: !expanded() }}
        >
          {props.demo.text}
        </blockquote>
      </a>
      <Show when={long()}>
        <button
          aria-expanded={expanded()}
          onClick={() => setExpanded(!expanded())}
        >
          {expanded() ? "Show less" : "Show more"}
        </button>
      </Show>
    </div>
  );
}

function galleryType(items: Clip[]) {
  const videos = items.filter((item) => item.video || item.youtube).length;
  if (!videos) return { item: "image", count: "photos" };
  if (videos === items.length) return { item: "video", count: "videos" };
  return { item: "item", count: "items" };
}

function Player(props: { demo: Demo }) {
  const items = props.demo.items;
  const gallery = galleryType(items);
  const [index, setIndex] = createSignal(0);
  let player!: HTMLDivElement;
  // Wait for the post to measure its text and insert the expansion button.
  onMount(() =>
    queueMicrotask(() => player.scrollIntoView({ block: "nearest" })),
  );
  return (
    <div class="player" ref={player}>
      <div class="toolbar">
        <Show when={props.demo.text}>
          <a
            class="attribution"
            href={props.demo.url}
            target="_blank"
            rel="noreferrer"
          >
            {props.demo.date ?? "Original post"}{" "}
            <ArrowUpRight size={14} />
          </a>
        </Show>
        <Show when={items.length > 1}>
          <button
            aria-label={"Previous " + gallery.item}
            onClick={() =>
              setIndex((index() + items.length - 1) % items.length)
            }
          >
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">
            {index() + 1} / {items.length}
          </span>
          <button
            aria-label={"Next " + gallery.item}
            onClick={() => setIndex((index() + 1) % items.length)}
          >
            <ChevronRight size={18} />
          </button>
        </Show>
        <button aria-label="Close" onClick={() => setOpened(undefined)}>
          <X size={18} />
        </button>
      </div>
      <Show when={props.demo.text}>
        <PostText demo={props.demo} />
      </Show>
      <Show when={items[index()]} keyed>
        {(clip) => (
          <div class="screen">
            <Media clip={clip} demo={props.demo} />
          </div>
        )}
      </Show>
    </div>
  );
}

function Thumbnail(props: { demo: Demo; name: string }) {
  const demo = props.demo;
  const clip = demo.items[0];
  const playable = clip?.video || clip?.youtube;
  const action = !clip ? "Read" : playable ? "Play" : "View";
  const label = postId(demo.url)
    ? "Original post by " + props.name + " " + demo.label
    : demo.label;
  const [poster, setPoster] = createSignal(clip?.poster);
  const caption = demo.date?.replace(", " + year, "") ?? demo.label;
  return (
    <div class="demo">
      <Show when={clip || demo.text}>
        <button
          class="poster"
          classList={{ note: !clip }}
          aria-label={action + " " + label}
          aria-expanded={opened() === demo}
          onClick={() => setOpened(opened() === demo ? undefined : demo)}
        >
          <Show
            when={poster()}
            fallback={clip ? !playable && "View image" : demo.label}
          >
            <img
              src={poster()}
              alt=""
              loading="lazy"
              onError={() => setPoster(undefined)}
            />
          </Show>
          <Show when={playable}>
            <span class="play">
              <Play size={14} fill="currentColor" />
            </span>
          </Show>
          <Show when={demo.items.length > 1}>
            <span class="count">
              {demo.items.length} {galleryType(demo.items).count}
            </span>
          </Show>
        </button>
      </Show>
      <a href={demo.url} aria-label={label} target="_blank" rel="noreferrer">
        <span class="source">
          <span>{caption}</span>
          <ArrowUpRight size={13} />
        </span>
      </a>
    </div>
  );
}

function Entry(props: { project: Project; items: Demo[] }) {
  const { project: p, items } = props;
  const by = p.handle?.label ?? p.name;
  const current = () => items.find((item) => item === opened());
  let strip!: HTMLDivElement;
  const [previous, setPrevious] = createSignal(false);
  const [next, setNext] = createSignal(false);
  function measure() {
    setPrevious(strip.scrollLeft > 1);
    setNext(strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 1);
  }
  onMount(() => {
    if (items.length < 3) return;
    const resize = new ResizeObserver(measure);
    resize.observe(strip);
    onCleanup(() => resize.disconnect());
  });
  function move(direction: number) {
    const step =
      strip.children[1].getBoundingClientRect().left -
      strip.children[0].getBoundingClientRect().left;
    const visible = Math.max(1, Math.round(strip.clientWidth / step));
    strip.scrollBy({ left: direction * visible * step });
  }
  return (
    <li id={p.id}>
      <div class="row">
        <div class="credit">
          <a
            class="name"
            href={p.links[0].url}
            target="_blank"
            rel="noreferrer"
          >
            <Show when={items.find((d) => d.avatar)?.avatar}>
              {(src) => (
                <img
                  alt=""
                  width="26"
                  height="26"
                  loading="lazy"
                  src={src()}
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              )}
            </Show>
            <span class="identity">
              <span>{p.name}</span>
              <Show when={p.handle}>
                {(handle) => <span class="handle">{handle().label}</span>}
              </Show>
            </span>
          </a>
          <Show when={p.work}>
            {(work) => (
              <Show
                when={work().url}
                fallback={<span class="project">{work().label}</span>}
              >
                {(url) => (
                  <a
                    class="project"
                    href={url()}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {work().label} <ArrowUpRight size={12} />
                  </a>
                )}
              </Show>
            )}
          </Show>
          <div class="topics">
            <For each={p.topics}>{(topic) => <span>{topic}</span>}</For>
          </div>
        </div>
        <div class="strip">
          <Show when={previous() || next()}>
            <div class="browse">
              <button
                aria-label={"Previous posts by " + by}
                disabled={!previous()}
                onClick={() => move(-1)}
              >
                <ChevronLeft size={19} />
              </button>
              <button
                aria-label={"Next posts by " + by}
                disabled={!next()}
                onClick={() => move(1)}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </Show>
          <div
            class="posts"
            classList={{ "has-next": next() }}
            ref={strip}
            onScroll={measure}
          >
            <For each={items}>
              {(demo) => <Thumbnail demo={demo} name={by} />}
            </For>
          </div>
        </div>
      </div>
      <Show when={current()} keyed>
        {(demo) => <Player demo={demo} />}
      </Show>
    </li>
  );
}
function App() {
  onMount(() => {
    if (!linked) return;
    const row = document.getElementById(linked.id);
    row
      ?.querySelector('[aria-expanded="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
    (row?.querySelector(".player") ?? row)?.scrollIntoView({ block: "center" });
  });
  return (
    <>
      <header>
        <h1>
          <a href="/">
            <img src="/cube.svg" width="26" height="26" alt="" />
            Voxel Builders
          </a>
        </h1>
        <div class="header-links">
          <a href={voxelSandboxes} title="Voxel Sandboxes list on X">
            Follow on X <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a href={repository}>
            GitHub <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <p>
          Demos from people building voxel&nbsp;games and physics sandboxes.
          Order is randomized on each refresh.
        </p>
      </header>
      <main>
        <ul>
          <For each={list}>{(row) => <Entry {...row} />}</For>
        </ul>
      </main>
      <footer>
        <a href={repository + "/issues/new?template=project.yml"}>
          Suggest a project
        </a>
        <a href={repository}>GitHub</a>
      </footer>
    </>
  );
}
render(() => <App />, document.getElementById("root")!);
