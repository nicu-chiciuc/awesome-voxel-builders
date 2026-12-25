import { render } from "solid-js/web";
import {
  createMemo,
  createSignal,
  For,
  Show,
  onCleanup,
  onMount,
} from "solid-js";
import {
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  Copy,
  Dices,
  ExternalLink,
  FlaskConical,
  Gamepad2,
  Grid2X2,
  Layers,
  List,
  Network,
  Plus,
  Search,
  SlidersHorizontal,
  Wrench,
  X,
} from "lucide-solid";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import {
  projects,
  topics,
  types,
  type Project,
  connections,
  matches,
  shuffle,
  video,
} from "./catalog.ts";
import { Media } from "./Media";

const repo = "https://github.com/nicu-chiciuc/voxel-builders";
const kinds = ["", ...types];
const names = [
  "All projects",
  "Games",
  "Engines & tools",
  "Experiments",
  "Related work",
];
const icons = [Boxes, Gamepad2, Wrench, FlaskConical, Layers];
const colors: Record<string, string> = {
  Building: "#bd8254",
  Destruction: "#ee7452",
  Lighting: "#e4b532",
  Magic: "#ad70d6",
  Multiplayer: "#e377a2",
  Physics: "#548aba",
  Rendering: "#54ab9f",
  Simulation: "#8490ca",
  Terrain: "#79a555",
  Water: "#489ce2",
};
const urlParams = () => new URLSearchParams(location.search);
const [params, setParams] = createSignal(urlParams());
const param = (name: string) => params().get(name) ?? "";
function update(values: Record<string, string>, replace = false) {
  const next = new URLSearchParams(params());
  for (const [key, value] of Object.entries(values))
    value ? next.set(key, value) : next.delete(key);
  const href = next.size ? "?" + next : "/";
  if (replace) history.replaceState(history.state, "", href);
  else history.pushState({ internal: true }, "", href);
  setParams(next);
}
function browse(values: Record<string, string>, replace = false) {
  update({ project: "", ...values }, replace);
  window.scrollTo(0, 0);
}
const reset = () => browse({ type: "", topic: "", q: "" });
const openProject = (p: Project) =>
  update({ project: p.id }, Boolean(param("project")));
const topic = (t: string) =>
  browse({ topic: t === param("topic") ? "" : t, type: "", q: "" });
function Related(props: { p: Project }) {
  return (
    <For each={connections(props.p)}>
      {(x) => (
        <button class="source" onClick={() => openProject(x.other)}>
          <span>
            {x.other.name}
            <small>{x.other.builder}</small>
          </span>
          <small>
            {x.reason || x.shared.join(" · ")} <ChevronRight size={14} />
          </small>
        </button>
      )}
    </For>
  );
}
function Tags(props: { p: Project; expandable?: boolean }) {
  const [expanded, setExpanded] = createSignal(false);
  return (
    <>
      <div class="tags">
        <For each={props.p.tags}>
          {(t) => (
            <button
              classList={{ selected: param("topic") === t }}
              onClick={() => topic(t)}
            >
              {t}
            </button>
          )}
        </For>
        <Show when={props.expandable}>
          <button
            class="related"
            aria-expanded={expanded()}
            aria-label={"Related to " + props.p.name}
            onClick={() => setExpanded(!expanded())}
          >
            <Network size={14} /> Related
          </button>
        </Show>
      </div>
      <Show when={expanded()}>
        <div class="neighbors">
          <Related p={props.p} />
        </div>
      </Show>
    </>
  );
}
function Entry(props: { p: Project; compact: boolean }) {
  const p = props.p;
  const builderLink = p.links.find(
    (l) =>
      !video(l.url) &&
      (l.label === p.builder ||
        l.url.includes("/channel/") ||
        /^https:\/\/x.com\//.test(l.url)),
  );
  return (
    <article classList={{ compact: props.compact }}>
      <div class="meta">
        <div class="lead">
          <h2>
            <button onClick={() => openProject(p)}>{p.name}</button>
          </h2>
          <div class="byline">
            <Show when={builderLink} fallback={p.builder}>
              {(l) => (
                <a href={l().url} target="_blank" rel="noreferrer">
                  {p.builder} <ArrowUpRight size={13} />
                </a>
              )}
            </Show>
            <span>·</span>
            {p.type === "Engine & tool" ? "Engine / tool" : p.type}
          </div>
        </div>
        <button
          class="icon"
          aria-label={"Explore " + p.name}
          title="Sources and related projects"
          onClick={() => openProject(p)}
        >
          <ChevronRight size={19} />
        </button>
      </div>
      <Show when={!props.compact}>
        <Media project={p} />
      </Show>
      <div class="notes">
        <p>{p.description}</p>
        <Tags p={p} expandable />
      </div>
    </article>
  );
}

function Details(props: { p: Project }) {
  const p = props.p;
  const [copied, setCopied] = createSignal(false);
  const close = () =>
    history.state?.internal ? history.back() : update({ project: "" }, true);
  let dialog!: HTMLDialogElement;
  onMount(() => {
    dialog.showModal();
    onCleanup(() => dialog.close());
  });
  return (
    <dialog
      ref={dialog}
      aria-label={p.name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog) close();
      }}
    >
      <div class="sheet">
        <div class="meta">
          <div>
            <h2>{p.name}</h2>
            <div class="byline">{p.builder}</div>
          </div>
          <button class="icon" aria-label="Close project" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <p>{p.description}</p>
        <Tags p={p} />
        <Media project={p} />
        <div class="meta">
          <h3>Project links</h3>
          <button
            class="small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  location.origin + "/?project=" + p.id,
                );
                setCopied(true);
              } catch {
                window.prompt(
                  "Copy project URL",
                  location.origin + "/?project=" + p.id,
                );
              }
            }}
          >
            {copied() ? <Check size={14} /> : <Copy size={14} />}
            {copied() ? "Copied" : "Copy link"}
          </button>
        </div>
        <For each={p.links}>
          {(l) => (
            <a class="source" href={l.url} target="_blank" rel="noreferrer">
              {l.label}{" "}
              <small>
                {new URL(l.url).hostname.replace(/^www\./, "")}{" "}
                <ExternalLink size={12} />
              </small>
            </a>
          )}
        </For>
        <h3>Connected projects</h3>
        <Related p={p} />
      </div>
    </dialog>
  );
}

function App() {
  const [order, setOrder] = createSignal(projects);
  const [mobile, setMobile] = createSignal(
    matchMedia("(max-width:760px)").matches,
  );
  const [filters, setFilters] = createSignal(false);
  let search!: HTMLInputElement;
  const compact = () => param("view") === "list";
  const type = () => (types.includes(param("type")) ? param("type") : "");
  const active = () => (topics.includes(param("topic")) ? param("topic") : "");
  const current = createMemo(() =>
    projects.find((p) => p.id === param("project")),
  );
  const searched = createMemo(() =>
    order().filter((p) => matches(p, param("q"))),
  );
  const results = createMemo(() =>
    searched().filter(
      (p) =>
        (!type() || p.type === type()) &&
        (!active() || p.tags.includes(active())),
    ),
  );
  const columns = createMemo(() => (mobile() || compact() ? [0] : [0, 1]));
  const title = () => active() || names[kinds.indexOf(type())];
  onMount(() => {
    const m = matchMedia("(max-width:760px)");
    const resize = () => setMobile(m.matches);
    const pop = () => setParams(urlParams());
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !current() &&
        e.target !== search &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        search.focus();
      }
    };
    m.addEventListener("change", resize);
    window.addEventListener("popstate", pop);
    window.addEventListener("keydown", key);
    onCleanup(() => {
      m.removeEventListener("change", resize);
      window.removeEventListener("popstate", pop);
      window.removeEventListener("keydown", key);
    });
  });
  return (
    <>
      <header>
        <div class="container bar">
          <a class="brand" href="/">
            <img width="36" height="36" src="/cube.svg" alt="" />
            Voxel Builders
          </a>
          <label class="search">
            <Search size={18} />
            <input
              ref={search}
              type="search"
              aria-label="Search directory"
              placeholder="Search projects, builders, topics…"
              value={param("q")}
              onInput={(e) => browse({ q: e.currentTarget.value }, true)}
            />
            <kbd>/</kbd>
          </label>
          <div class="actions">
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub repository"
              title="GitHub repository"
            >
              <svg
                viewBox="0 0 24 24"
                width="23"
                height="23"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 .5A11.8 11.8 0 0 0 8.3 23.5c.6.1.8-.26.8-.57v-2.2c-3.34.72-4.04-1.42-4.04-1.42-.54-1.38-1.33-1.75-1.33-1.75-1.09-.75.08-.73.08-.73 1.21.09 1.85 1.25 1.85 1.25 1.07 1.85 2.81 1.32 3.5 1.01.1-.78.42-1.32.76-1.62-2.67-.3-5.47-1.34-5.47-5.96 0-1.32.47-2.39 1.24-3.23-.12-.3-.54-1.53.12-3.19 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.89.12 3.19.77.84 1.24 1.91 1.24 3.23 0 4.63-2.81 5.65-5.48 5.95.43.38.81 1.11.81 2.24v3.23c0 .32.22.68.83.57A11.8 11.8 0 0 0 12 .5" />
              </svg>
            </a>
            <a
              class="add"
              target="_blank"
              rel="noreferrer"
              href={repo + "/issues/new?template=project.yml"}
            >
              <Plus size={17} /> Suggest<span> a project</span>
            </a>
          </div>
        </div>
      </header>
      <div class="container layout">
        <aside classList={{ open: filters() }}>
          <h3>Browse</h3>
          <For each={kinds}>
            {(k, i) => {
              const Icon = icons[i()];
              return (
                <button
                  aria-pressed={type() === k && !active()}
                  onClick={() => {
                    browse({ type: k, topic: "" });
                    setFilters(false);
                  }}
                >
                  <Icon size={17} />
                  {names[i()]}
                  <small>
                    {searched().filter((p) => !k || p.type === k).length}
                  </small>
                </button>
              );
            }}
          </For>
          <h3>Topics</h3>
          <For each={topics}>
            {(t) => (
              <button
                aria-pressed={active() === t}
                onClick={() => {
                  browse({ topic: active() === t ? "" : t, type: "" });
                  setFilters(false);
                }}
              >
                <i style={{ "--color": colors[t] }} />
                {t}
                <small>
                  {searched().filter((p) => p.tags.includes(t)).length}
                </small>
              </button>
            )}
          </For>
        </aside>
        <main>
          <div class="toolbar">
            <h1>
              {title()} <small aria-live="polite">{results().length}</small>
            </h1>
            <div class="controls">
              <button
                class="filter"
                aria-expanded={filters()}
                onClick={() => setFilters(!filters())}
                aria-label="Filters"
              >
                <SlidersHorizontal size={18} />
              </button>
              <button
                class="shuffle"
                title="Shuffle projects"
                aria-label="Shuffle projects"
                onClick={() => setOrder(shuffle(order()))}
              >
                <Dices size={18} />
                <span>Shuffle</span>
              </button>
              <div class="views">
                <button
                  aria-label="Gallery view"
                  aria-pressed={!compact()}
                  onClick={() => browse({ view: "" })}
                >
                  <Grid2X2 size={17} />
                </button>
                <button
                  aria-label="List view"
                  aria-pressed={compact()}
                  onClick={() => browse({ view: "list" })}
                >
                  <List size={19} />
                </button>
              </div>
            </div>
          </div>
          <Show
            when={results().length}
            fallback={
              <div class="empty">
                No matching projects.{" "}
                <button onClick={reset}>Clear search and filters</button>
              </div>
            }
          >
            <div class="feed" classList={{ list: compact() }}>
              <For each={columns()}>
                {(i) => (
                  <div class="column">
                    <For
                      each={results().filter(
                        (_, j) => j % columns().length === i,
                      )}
                    >
                      {(p) => <Entry p={p} compact={compact()} />}
                    </For>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </main>
      </div>
      <Show when={current()} keyed>
        {(p) => <Details p={p} />}
      </Show>
    </>
  );
}
render(() => <App />, document.getElementById("root")!);
