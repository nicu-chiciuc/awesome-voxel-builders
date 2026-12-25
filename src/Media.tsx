import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { ChevronLeft, ChevronRight, ExternalLink, Play } from "lucide-solid";
import { type Project, type Link, video } from "./catalog.ts";

type Widget = {
  widgets: {
    createTweet: (
      id: string,
      node: HTMLElement,
      opts: Record<string, unknown>,
    ) => Promise<HTMLElement | undefined>;
  };
};
let widgets: Promise<Widget> | undefined;
function loadX() {
  return (widgets ??= new Promise<Widget>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://platform.twitter.com/widgets.js";
    tag.onload = () => resolve((window as Window & { twttr?: Widget }).twttr!);
    tag.onerror = () => {
      widgets = undefined;
      reject(Error("X blocked"));
    };
    document.head.appendChild(tag);
  }));
}

function Post(props: { id: string; url: string }) {
  let target!: HTMLDivElement;
  const [state, setState] = createSignal("waiting");
  onMount(() => {
    let cancelled = false;
    let timeout: number | undefined;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timeout = window.setTimeout(() => setState("error"), 13000);
        try {
          const api = await loadX();
          if (cancelled) return;
          const embed = await api.widgets.createTweet(props.id, target, {
            conversation: "none",
            dnt: true,
            align: "center",
            width: 550,
          });
          if (!cancelled) setState(embed ? "shown" : "error");
        } catch {
          setState("error");
        } finally {
          clearTimeout(timeout);
        }
      },
      { rootMargin: "650px" },
    );
    observer.observe(target);
    onCleanup(() => {
      cancelled = true;
      observer.disconnect();
      clearTimeout(timeout);
    });
  });
  return (
    <div class="post" classList={{ loading: state() === "waiting" }}>
      <div ref={target} />
      <Show when={state() !== "shown"}>
        <a
          class="post-message"
          href={props.url}
          target="_blank"
          rel="noreferrer"
        >
          {state() === "waiting"
            ? "Loading post…"
            : "Post unavailable here. Open on X"}{" "}
          <ExternalLink size={14} />
        </a>
      </Show>
    </div>
  );
}

function Clip(props: { link: Link; poster?: string }) {
  const { source, id } = video(props.link.url)!;
  const [play, setPlay] = createSignal(false);
  const [thumb, setThumb] = createSignal("maxresdefault");
  if (source === "X") return <Post id={id} url={props.link.url} />;
  if (source === "Video")
    return (
      <video
        controls
        preload="none"
        poster={props.poster}
        src={id}
        playsinline
      />
    );
  return (
    <Show
      when={play()}
      fallback={
        <button
          class="cover"
          aria-label={"Play " + props.link.label}
          onClick={() => setPlay(true)}
        >
          <Show when={thumb()}>
            <img
              src={"https://i.ytimg.com/vi/" + id + "/" + thumb() + ".jpg"}
              alt=""
              loading="lazy"
              onError={() =>
                setThumb((t) => (t === "maxresdefault" ? "hqdefault" : ""))
              }
            />
          </Show>
          <span class="play">
            <Play size={22} fill="currentColor" />
          </span>
        </button>
      }
    >
      <iframe
        title={props.link.label}
        src={
          "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0"
        }
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
      />
    </Show>
  );
}

export function Media(props: { project: Project }) {
  const p = props.project;
  const clips = p.links.filter((l) => video(l.url));
  const [index, setIndex] = createSignal(0);
  const [imageOk, setOk] = createSignal(true);
  const current = () => clips[index()];
  if (!clips.length)
    return (
      <Show when={p.image && imageOk()}>
        <a
          target="_blank"
          rel="noreferrer"
          href={p.links.at(-1)!.url}
          aria-label={p.name}
        >
          <img
            class="still"
            loading="lazy"
            alt={p.name}
            src={p.image}
            onError={() => setOk(false)}
          />
        </a>
      </Show>
    );
  return (
    <div class="media">
      <Show when={current()} keyed>
        {(link) => <Clip link={link} poster={p.image} />}
      </Show>
      <div class="caption">
        <a
          href={current().url}
          target="_blank"
          rel="noreferrer"
          title={current().label}
        >
          <span>{current().label}</span>
          <ExternalLink size={12} />
        </a>
        <Show when={clips.length > 1}>
          <div class="step">
            <button
              aria-label="Previous clip"
              onClick={() =>
                setIndex((index() + clips.length - 1) % clips.length)
              }
            >
              <ChevronLeft size={16} />
            </button>
            <span aria-live="polite">
              {index() + 1} / {clips.length}
            </span>
            <button
              aria-label="Next clip"
              onClick={() => setIndex((index() + 1) % clips.length)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </Show>
      </div>
    </div>
  );
}
