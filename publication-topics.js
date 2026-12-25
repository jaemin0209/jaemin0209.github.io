export const topics = [
  { id: "alzheimers", label: "Alzheimer’s disease" },
  { id: "stroke", label: "Stroke" },
  { id: "imaging", label: "Imaging" },
];

export function publicationTopic(publication) {
  if (topics.some(({ id }) => id === publication.topic)) return publication.topic;
  if (publication.topic === "other") return "other";
  const title = String(publication.title || "");
  if (/alzheimer|lecanemab|donanemab|amyloid|dementia/i.test(title)) return "alzheimers";
  if (/stroke|infarct|ischemi[ac]|\bTIA\b|cerebrovascular|carotid stent/i.test(title)) return "stroke";
  if (/imaging|angiogra|tomogra|\bCTA\b|\bMRI\b|reconstruction/i.test(title)) return "imaging";
  return "other";
}

const SVG = "http://www.w3.org/2000/svg";

function bubbleArt() {
  const art = document.createElementNS(SVG, "svg");
  art.setAttribute("class", "pub-bubble-art");
  art.setAttribute("viewBox", "0 0 32 32");
  art.setAttribute("shape-rendering", "crispEdges");
  art.setAttribute("aria-hidden", "true");
  art.setAttribute("focusable", "false");
  const paths = [
    ["shadow", "M8 27h16v1h-2v1H10v-1H8zM11 30h11v1H11z"],
    ["rim", "M11 2h10v1h3v2h3v3h2v3h1v10h-1v3h-2v3h-3v2h-3v1H11v-1H8v-2H5v-3H3v-3H2V11h1V8h2V5h3V3h3z"],
    ["glass", "M11 4h10v1h3v2h3v4h1v10h-1v3h-3v3h-3v1H11v-1H8v-3H5v-3H4V11h1V8h3V5h3z"],
    ["depth", "M4 19h2v4h2v2h4v2h8v-1h4v-3h3v-3h1v1h-1v3h-3v3h-3v1H11v-1H8v-3H5v-3H4z"],
    ["wash", "M8 8h3V6h9v1h3v2h2v3h1v5h-2v3h-2v1h-3v2h-8v-2H8v-3H6v-6h2z"],
    ["light", "M10 3h11v1h-8v1h-3v2H8v2H6v3H4v-2h1V8h2V6h2V4h1zM4 18h1v3h1v2h2v2h2v1H8v-1H6v-2H5v-2H4zM18 27h4v-1h3v-2h2v-2h2v2h-2v2h-3v2h-6z"],
    ["sheen", "M10 9h4v2h-2v2h-2v2H8v-4h2zM24 17h2v3h-2v2h-3v2h-5v-1h4v-2h2v-2h2zM23 5h2v1h2v2h1v3h-1V9h-2V7h-2z"],
    ["glint", "M9 10h2V8h3v2h-2v2H9zM8 13h2v2H8zM24 19h2v2h-2zM18 25h3v1h-3zM13 16h1v1h-1z"],
  ];
  for (const [layer, data] of paths) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("class", `pub-bubble-${layer}`);
    path.setAttribute("d", data);
    art.append(path);
  }
  return art;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function rankedTopics(counts) {
  return [...topics].sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));
}

const popPixels = [
  [44, 12, -4, -11], [66, 20, 7, -9], [84, 40, 12, -3], [79, 65, 11, 7],
  [59, 82, 4, 10], [30, 78, -8, 10], [16, 55, -12, 3], [20, 30, -10, -8],
];

function popBubble(figure, onFinish) {
  const shell = figure.querySelector(".pub-bubble-shell");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof shell.animate !== "function") {
    onFinish();
    return null;
  }

  const burst = element("span", "pub-pop-burst");
  burst.setAttribute("aria-hidden", "true");
  const sparks = popPixels.map(([x, y]) => {
    const pixel = element("span", "pub-pop-pixel");
    pixel.style.left = `${x}%`;
    pixel.style.top = `${y}%`;
    burst.append(pixel);
    return pixel;
  });
  figure.append(burst);

  const shellPop = shell.animate([
    { transform: "scale(1)", opacity: 1 },
    { transform: "scale(1.12, .92)", opacity: 1, offset: .19 },
    { transform: "scale(1.16)", opacity: 0, offset: .32 },
    { transform: "scale(.86)", opacity: .18, offset: .65 },
    { transform: "scale(1)", opacity: 1 },
  ], { duration: 225, easing: "ease-out" });
  const animations = sparks.map((pixel, index) => {
    const [, , x, y] = popPixels[index];
    return pixel.animate([
      { transform: "translate(0, 0)", opacity: 0 },
      { transform: `translate(${Math.round(x / 3)}px, ${Math.round(y / 3)}px)`, opacity: 1, offset: .22 },
      { transform: `translate(${x}px, ${y}px)`, opacity: 0 },
    ], { delay: 38 + (index % 3) * 9, duration: 205, easing: "steps(5, end)" });
  });

  shellPop.finished.then(onFinish, () => {});
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => burst.remove());
  return () => {
    shellPop.cancel();
    for (const animation of animations) animation.cancel();
    burst.remove();
  };
}

export function renderPublicationTopics(container, publications, articles) {
  const groups = new Map([...topics.map(({ id }) => [id, []]), ["other", []]]);
  publications.forEach((publication, index) => groups.get(publicationTopic(publication)).push(articles[index]));

  const hint = element("p", "pub-topic-hint", "Pick a bubble to browse publications by topic.");
  const controls = element("div", "pub-topic-controls");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Publication topics");
  const panels = element("div", "pub-topic-panels");
  const entries = [];
  let pending = null;
  let cancelPop = null;

  function activate(next) {
    for (const entry of entries) {
      const open = next === entry;
      entry.button.setAttribute("aria-expanded", String(open));
      entry.panel.hidden = !open;
    }
  }

  const counts = new Map([...groups].map(([id, records]) => [id, records.length]));
  // Keep declared topic order for ties, and use the ranked position for the layout.
  for (const { id, label } of rankedTopics(counts)) {
    const records = groups.get(id);
    const button = element("button", `pub-topic pub-topic--${id}`);
    button.type = "button";
    button.id = `pub-topic-${id}`;
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", `pub-list-${id}`);
    // Counts determine bubble size; cap the scale so even crowded topics fit mobile.
    button.style.setProperty("--pub-tier", String(Math.min(records.length, 7)));
    const figure = element("span", "pub-topic-figure");
    const shell = element("span", "pub-bubble-shell");
    shell.append(bubbleArt());
    figure.append(shell);
    button.append(
      figure,
      element("span", "pub-topic-name", label),
      element("span", "pub-topic-count", `${records.length} ${records.length === 1 ? "publication" : "publications"}`),
    );
    const panel = element("div", "pub-topic-list");
    panel.id = `pub-list-${id}`;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", button.id);
    panel.hidden = true;
    if (records.length) panel.append(...records);
    else panel.append(element("p", "pub-topic-hint", "No publications in this topic yet."));

    const entry = { button, panel };
    entries.push(entry);
    button.addEventListener("click", () => {
      const closing = pending === entry || button.getAttribute("aria-expanded") === "true";
      cancelPop?.();
      cancelPop = null;
      pending = null;
      if (closing) {
        activate(null);
        return;
      }
      pending = entry;
      cancelPop = popBubble(figure, () => {
        if (pending !== entry) return;
        pending = null;
        activate(entry);
      });
    });
    controls.append(button);
    panels.append(panel);
  }

  container.replaceChildren(hint, controls, panels);
  const other = groups.get("other");
  if (other.length) {
    const details = element("details", "pub-topic-other");
    details.append(element("summary", "", `More publications (${other.length})`), ...other);
    container.append(details);
  }
}
