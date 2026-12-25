import { createSignal, For, onMount, Show } from "solid-js";
import { render } from "solid-js/web";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-solid";
import "@fontsource-variable/dm-sans";
import "./style.css";
import {
  demos,
  profile,
  projects,
  type Demo,
  type Project,
} from "./catalog.ts";

const params = new URLSearchParams(location.search);
const linked = projects.find((p) => p.id === params.get("project"));
const section =
  linked?.section ??
  (params.get("view") === "library" ? "library" : "creators");
const list = projects.filter((p) => p.section === section);
const [playing, setPlaying] = createSignal<Demo>();

function Preview(props: { demo: Demo; by: string }) {
  const demo = props.demo;
  const label = demo.avatar ? "Demo by " + props.by : demo.label;
  const [failed, setFailed] = createSignal(false);
  const [poster, setPoster] = createSignal(demo.poster);
  const unavailable = () => {
    setFailed(true);
    if (playing() === demo) setPlaying(undefined);
  };
  const image = () => (
    <Show
      when={poster()}
      fallback={
        <span class="fallback">
          {demo.video || demo.youtube ? "Play video" : demo.label}
        </span>
      }
    >
      <img
        src={poster()}
        alt=""
        loading="lazy"
        onError={() => setPoster(undefined)}
      />
    </Show>
  );
  if (!demo.video && !demo.youtube) {
    return (
      <a
        class="frame"
        href={demo.url}
        aria-label={label}
        target="_blank"
        rel="noreferrer"
      >
        {image()}
      </a>
    );
  }
  return (
    <div class="frame">
      <Show
        when={!failed()}
        fallback={
          <a class="fallback" href={demo.url} target="_blank" rel="noreferrer">
            Watch at source ↗
          </a>
        }
      >
        <Show
          when={playing() === demo}
          fallback={
            <button
              class="poster"
              aria-label={"Play " + label}
              onClick={() => setPlaying(demo)}
            >
              {image()}{" "}
              <span class="play">
                <Play size={16} fill="currentColor" strokeWidth={1} />
              </span>
            </button>
          }
        >
          <Show
            when={demo.youtube}
            fallback={
              <video
                src={demo.video}
                aria-label={label}
                autoplay
                controls
                playsinline
                onError={unavailable}
                onEnded={() => setPlaying(undefined)}
              />
            }
          >
            {(id) => (
              <iframe
                title={demo.label}
                src={
                  "https://www.youtube-nocookie.com/embed/" +
                  id() +
                  "?autoplay=1&rel=0"
                }
                referrerpolicy="strict-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowfullscreen
              />
            )}
          </Show>
        </Show>
      </Show>
    </div>
  );
}

function Entry(props: { project: Project }) {
  const p = props.project;
  const items = demos(p);
  const [index, setIndex] = createSignal(0);
  const current = () => items[index()];
  const url = profile(p);
  const creator = section === "creators";
  const name = creator
    ? url
      ? "@" + url.split("/").at(-1)
      : p.builder
    : p.name;
  const credit = p.links[0].url;
  const change = (delta: number) => {
    if (playing() === current()) setPlaying(undefined);
    setIndex((i) => (i + delta + items.length) % items.length);
  };
  return (
    <li id={p.id}>
      <Show when={current()} keyed>
        {(demo) => <Preview demo={demo} by={name} />}
      </Show>
      <div class="credit">
        <a
          class="name"
          href={credit}
          target="_blank"
          rel="noreferrer"
          title={p.builder}
        >
          <Show when={creator && items[0].avatar}>
            {(src) => (
              <img
                alt=""
                width="22"
                height="22"
                loading="lazy"
                src={src()}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
          </Show>
          {name}
        </a>
        <Show when={items.length > 1}>
          <div class="pages">
            <button
              aria-label={"Previous demo by " + name}
              onClick={() => change(-1)}
            >
              <ChevronLeft size={15} />
            </button>
            <span aria-live="polite">
              {index() + 1}/{items.length}
            </span>
            <button
              aria-label={"Next demo by " + name}
              onClick={() => change(1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </Show>
        <a
          class="source"
          href={current().url}
          aria-label={
            current().avatar
              ? "Original post by " + name
              : "Open " + current().label
          }
          target="_blank"
          rel="noreferrer"
        >
          <Show when={current().avatar}>Original post</Show>
          <ArrowUpRight size={14} />
        </a>
      </div>
    </li>
  );
}
function App() {
  onMount(() => {
    if (linked)
      document.getElementById(linked.id)?.scrollIntoView({ block: "center" });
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
        <nav>
          <a
            href="/"
            aria-current={section === "creators" ? "page" : undefined}
          >
            Creators
          </a>
          <a
            href="/?view=library"
            aria-current={section === "library" ? "page" : undefined}
          >
            Games &amp; tools
          </a>
        </nav>
      </header>
      <main>
        <ul>
          <For each={list}>{(p) => <Entry project={p} />}</For>
        </ul>
      </main>
      <footer>
        <a href="https://github.com/nicu-chiciuc/voxel-builders/issues/new?template=project.yml">
          Suggest a project
        </a>
        <a href="https://github.com/nicu-chiciuc/voxel-builders">GitHub</a>
      </footer>
    </>
  );
}
render(() => <App />, document.getElementById("root")!);
