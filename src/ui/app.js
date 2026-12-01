// The reference interface. It owns the DOM and the browser APIs; every
// decision about what belongs in a brief is made by src/core.

import {
  DATASET_AS_OF,
  buildLink,
  generateBrief,
  parseLink,
  searchDestinations,
  toJson,
  toMarkdown,
} from "../core/index.js";
import { loadState, removeTrip, saveState, upsertTrip } from "./store.js";
import { briefView, chooserView, footerHtml, printBar, topbarHtml } from "./views.js";

const state = {
  view: "chooser",
  query: "",
  hover: null,
  results: searchDestinations(""),
  input: {},
  brief: null,
  activePhase: "prepare",
  ticked: new Set(),
  printMode: false,
  trips: [],
  activeTripId: null,
  asOf: DATASET_AS_OF,
  note: "",
};

let main;
let topbarRight;
let footbar;

/**
 * Boot the interface: read the link, restore saved state, render, and wire the
 * one delegated listener set the whole app uses.
 * @returns {void}
 * @example
 * import { start } from "./ui/app.js";
 * start();
 */
export function start() {
  main = document.getElementById("main");
  topbarRight = document.getElementById("topbarRight");
  footbar = document.getElementById("footbar");

  const saved = loadState();
  state.trips = saved.trips;
  state.activeTripId = saved.activeId;

  const { input, print } = parseLink(globalThis.location?.search ?? "");
  // `?phase=` is an interface-only deep link for demos and screenshots; the
  // engine's handoff contract does not know about it.
  const phase = new URLSearchParams(globalThis.location?.search ?? "").get("phase");
  if (["prepare", "arrival", "daily", "culture", "departure"].includes(phase)) {
    state.activePhase = phase;
  }
  if (Object.keys(input).length) {
    state.input = input;
    state.printMode = print;
    openBrief(input, { pushLink: false });
  } else if (saved.activeId) {
    const trip = saved.trips.find((entry) => entry.id === saved.activeId);
    if (trip) {
      state.ticked = new Set(trip.ticked);
      openBrief(trip.profile, { pushLink: false, keepTicks: true });
    } else {
      render();
    }
  } else {
    render();
  }

  main.addEventListener("click", onClick);
  main.addEventListener("input", onInput);
  main.addEventListener("change", onChange);
  main.addEventListener("keydown", onKeydown);
  main.addEventListener("mouseover", onHover);
  main.addEventListener("focusin", onHover);
  topbarRight.addEventListener("click", onClick);
  globalThis.addEventListener("popstate", () => {
    const { input: next, print } = parseLink(globalThis.location.search);
    state.printMode = print;
    if (Object.keys(next).length) openBrief(next, { pushLink: false, keepTicks: true });
    else { state.view = "chooser"; render(); }
  });
}

function render() {
  if (state.view === "brief" && state.brief) {
    main.innerHTML = (state.printMode ? printBar() : "") + briefView(state);
    document.body.classList.toggle("print-mode", state.printMode);
  } else {
    state.results = searchDestinations(state.query);
    main.innerHTML = chooserView(state);
    document.body.classList.remove("print-mode");
  }
  topbarRight.innerHTML = topbarHtml(state);
  footbar.innerHTML = footerHtml(state);
  if (state.note) {
    const slot = document.getElementById("actionNote");
    if (slot) slot.textContent = state.note;
  }
}

function openBrief(input, options = {}) {
  try {
    state.input = { ...input };
    state.brief = generateBrief(input);
    state.input = { ...state.brief.profile };
    if (!options.keepTicks) state.ticked = new Set();
    state.view = "brief";
    state.activePhase = state.activePhase || "prepare";
    if (options.pushLink !== false) pushLink();
    render();
    main.focus({ preventScroll: true });
  } catch (error) {
    state.view = "chooser";
    state.note = "";
    render();
    const slot = main.querySelector(".list-count");
    if (slot) slot.textContent = `Không sinh được cẩm nang: ${error.message}`;
  }
}

function pushLink() {
  const query = buildLink(state.brief.profile, { print: state.printMode });
  const url = `${globalThis.location.pathname}${query}`;
  globalThis.history?.replaceState(null, "", url);
}

function onClick(event) {
  const open = event.target.closest("[data-open]");
  if (open) {
    openBrief({ ...state.input, dest: open.dataset.open });
    return;
  }
  const tab = event.target.closest("[data-phase]");
  if (tab) {
    state.activePhase = tab.dataset.phase;
    render();
    return;
  }
  const act = event.target.closest("[data-act]");
  if (act) {
    doAction(act.dataset.act);
    return;
  }
  const tripOpen = event.target.closest("[data-trip]");
  if (tripOpen) {
    const trip = state.trips.find((entry) => entry.id === tripOpen.dataset.trip);
    if (trip) {
      state.activeTripId = trip.id;
      state.ticked = new Set(trip.ticked);
      openBrief(trip.profile, { keepTicks: true });
    }
    return;
  }
  const drop = event.target.closest("[data-drop]");
  if (drop) {
    const next = removeTrip({ trips: state.trips, activeId: state.activeTripId }, drop.dataset.drop);
    state.trips = next.trips;
    state.activeTripId = next.activeId;
    saveState(next);
    render();
  }
}

function onInput(event) {
  if (event.target.id === "search") {
    state.query = event.target.value;
    state.results = searchDestinations(state.query);
    const list = main.querySelector(".dest-list");
    const count = main.querySelector(".list-count");
    if (list && count) {
      // Repaint only the list, so the caret stays in the search field.
      const fresh = document.createElement("div");
      fresh.innerHTML = chooserView(state);
      list.innerHTML = fresh.querySelector(".dest-list").innerHTML;
      count.textContent = fresh.querySelector(".list-count").textContent;
    }
  }
}

function onChange(event) {
  const tick = event.target.closest("[data-tick]");
  if (tick) {
    const id = tick.dataset.tick;
    if (tick.checked) state.ticked.add(id); else state.ticked.delete(id);
    tick.closest(".item")?.classList.toggle("done", tick.checked);
    persistTicks();
    refreshProgress();
    return;
  }
  if (event.target.closest("#profileForm")) {
    openBrief(readForm(), { keepTicks: true });
  }
}

function onKeydown(event) {
  const pin = event.target.closest(".pin");
  if (pin && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openBrief({ ...state.input, dest: pin.dataset.slug });
  }
}

function onHover(event) {
  const hoverTarget = event.target.closest("[data-hover], .pin");
  if (!hoverTarget) return;
  const slug = hoverTarget.dataset.hover ?? hoverTarget.dataset.slug;
  if (!slug || slug === state.hover || state.view !== "chooser") return;
  state.hover = slug;
  const wrap = main.querySelector(".map-wrap");
  if (!wrap) return;
  const fresh = document.createElement("div");
  fresh.innerHTML = chooserView(state);
  wrap.innerHTML = fresh.querySelector(".map-wrap").innerHTML;
}

function readForm() {
  const form = document.getElementById("profileForm");
  if (!form) return state.input;
  const data = new FormData(form);
  return {
    dest: state.brief.destination.slug,
    start: data.get("start") || state.brief.profile.start,
    days: Number(data.get("days")) || state.brief.profile.days,
    who: data.get("who"),
    mobility: data.get("mobility"),
    origin: data.get("origin"),
    passportMonths: Number(data.get("passportMonths")),
    interests: data.getAll("interests"),
    diet: data.getAll("diet"),
    budget: data.get("budget"),
    driving: data.get("driving") === "on",
  };
}

function persistTicks() {
  if (!state.activeTripId) return;
  const trip = state.trips.find((entry) => entry.id === state.activeTripId);
  if (!trip) return;
  const next = upsertTrip({ trips: state.trips, activeId: state.activeTripId }, {
    ...trip, profile: state.brief.profile, ticked: [...state.ticked],
  });
  state.trips = next.trips;
  saveState(next);
}

function refreshProgress() {
  const rail = main.querySelector(".rail");
  if (!rail) return;
  const fresh = document.createElement("div");
  fresh.innerHTML = briefView(state);
  const next = fresh.querySelector(".rail");
  if (next) rail.innerHTML = next.innerHTML;
  const counts = main.querySelectorAll(".cd-count");
  const freshCounts = fresh.querySelectorAll(".cd-count");
  counts.forEach((node, index) => {
    if (freshCounts[index]) node.textContent = freshCounts[index].textContent;
  });
  const dots = main.querySelectorAll(".cd-dot");
  const freshDots = fresh.querySelectorAll(".cd-dot");
  dots.forEach((node, index) => {
    node.classList.toggle("full", freshDots[index]?.classList.contains("full") ?? false);
  });
}

function doAction(action) {
  const brief = state.brief;
  switch (action) {
    case "back":
      state.view = "chooser";
      state.printMode = false;
      globalThis.history?.replaceState(null, "", globalThis.location.pathname);
      render();
      break;
    case "print":
      state.printMode = true;
      pushLink();
      render();
      break;
    case "unprint":
      state.printMode = false;
      pushLink();
      render();
      break;
    case "doprint":
      // A closed <details> does not print, so every reason is opened first.
      main.querySelectorAll("details.why").forEach((node) => { node.open = true; });
      globalThis.print?.();
      break;
    case "md":
      download(`cam-nang-${brief.destination.slug}.md`, toMarkdown(brief, { ticked: [...state.ticked] }), "text/markdown");
      say("Đã tải bản Markdown");
      break;
    case "json":
      download(`cam-nang-${brief.destination.slug}.json`, toJson(brief, { ticked: [...state.ticked] }), "application/json");
      say("Đã tải bản JSON");
      break;
    case "copy":
      copy(toMarkdown(brief, { ticked: [...state.ticked] }), "Đã sao chép cẩm nang dạng Markdown");
      break;
    case "link":
      copy(`${globalThis.location.origin}${globalThis.location.pathname}${buildLink(brief.profile)}`, "Đã sao chép liên kết chia sẻ");
      break;
    case "save": {
      const name = `${brief.destination.name} · ${brief.profile.days} ngày`;
      const next = upsertTrip({ trips: state.trips, activeId: state.activeTripId }, {
        id: state.activeTripId ?? undefined,
        name,
        profile: brief.profile,
        ticked: [...state.ticked],
      });
      state.trips = next.trips;
      state.activeTripId = next.activeId;
      saveState(next);
      say(`Đã lưu “${name}”`);
      render();
      break;
    }
    default:
      break;
  }
}

function say(message) {
  state.note = message;
  const slot = document.getElementById("actionNote");
  if (slot) slot.textContent = message;
}

function download(filename, text, type) {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function copy(text, message) {
  const done = () => say(message);
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.append(area);
  area.select();
  try {
    document.execCommand("copy");
    done();
  } catch {
    say("Trình duyệt không cho sao chép tự động — hãy tải bản Markdown");
  }
  area.remove();
}
