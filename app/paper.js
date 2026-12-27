// The page of notes: a sheet of ruled paper with handwriting on it, drawn like
// NotebookPage in the app (640 × 840) and scaled to the room it gets. What's
// drawn on top follows AnnotatedPage: the boxes, the sentence graph, the
// highlighter, and the line under your finger.
import { esc, haptic, highlight } from "./ui.js";

const WIDTH = 640, HEIGHT = 840;
const FIRST = 63, STEP = 58, LEFT = 78;   // where the rows start, and how far apart they are
const TEXT_WIDTH = 470;                   // between the margin and the star
export const ROWS_PER_PAGE = 12;          // lines under the title on one page
// a tiny wobble, so the handwriting never looks typeset
const TILT = [-0.5, 0.3, -0.2, 0.45, -0.35, 0.2, -0.4, 0.35, -0.15, 0.4, -0.3];
const DRIFT = [0, 6, 2, 9, 3, 0, 7, 4, 10, 2, 5];

let ruler = null;
/** A line as the rows it takes on the page, broken between words. */
export function rowsOf(line) {
  ruler ||= document.createElement("canvas").getContext("2d");
  ruler.font = "300 22.5px Noteworthy, 'Bradley Hand', 'Segoe Print', cursive";
  const rows = [];
  let row = "";
  for (const word of line.trim().split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && ruler.measureText(next).width > TEXT_WIDTH) { rows.push(row); row = word; } else row = next;
  }
  return row ? [...rows, row] : rows;
}

// ---------- drawing ----------
/** `titled`: the first line is the page's title (its part in brackets is in red ink). */
export function drawPaper(paper, lines, titled) {
  paper.querySelectorAll(".line, .graph, .paper-art, .paper-photo").forEach((el) => el.remove());
  const height = Math.max(HEIGHT, FIRST + STEP * lines.length + 23);
  paper.dataset.height = height;
  paper.style.height = `${height}px`;
  const holes = [0.18, 0.5, 0.82].map((y) => `<circle cx="24" cy="${(height * y).toFixed(1)}" r="9"/>`).join("");
  const star = Array.from({ length: 5 }, (_, i) => {
    const angle = i * 0.8 * Math.PI - 0.5 * Math.PI;
    return `${(588 + 15 * Math.cos(angle)).toFixed(1)} ${(742 + 15 * Math.sin(angle)).toFixed(1)}`;
  }).join("L");
  paper.insertAdjacentHTML("afterbegin", `<svg class="paper-art" viewBox="0 0 ${WIDTH} ${height}" aria-hidden="true">
    <g fill="#e0dbd1">${holes}</g>
    ${titled ? '<path d="M78 138c85 5 170-6 250-2" stroke="#213373" stroke-opacity=".75" stroke-width="2.4"/>' : ""}
    <path d="M${star}Z" stroke="#c7333d" stroke-opacity=".8" stroke-width="2"/></svg>`);
  paper.insertAdjacentHTML("beforeend", lines.map((text, i) => {
    const title = titled && i === 0;
    const [x, tilt] = title ? [0, -0.6] : [DRIFT[(i - 1 + 11) % 11], TILT[(i - 1 + 11) % 11]];
    const ink = title ? esc(text).replace(/(\([^)]*\))\s*$/, '<span class="reminder">$1</span>') : esc(text);
    return `<p class="line${title ? " line-title" : ""}" data-line="${i}" style="top:${FIRST + STEP * i}px;transform:translateX(${x}px) rotate(${tilt}deg)"><span>${ink}</span></p>`;
  }).join(""));
}

/** Fits the page into the room, keeping its shape. */
export function fitPaper(wrap, paper, maxHeight, maxWidth) {
  const height = Number(paper.dataset.height) || HEIGHT;
  const scale = Math.min(maxHeight / height, maxWidth / WIDTH);
  wrap.style.width = `${(WIDTH * scale).toFixed(1)}px`;
  wrap.style.height = `${(height * scale).toFixed(1)}px`;
  paper.style.setProperty("--k", scale.toFixed(4));
  paper.style.setProperty("--u", (1 / scale).toFixed(4));  // one point on the screen, on the page
}

const lineAt = (paper, index) => paper.querySelector(`.line[data-line="${index}"]`);

/** A highlighter stroke over the idea's lines, each idea in its own colour. */
export function highlightIdea(paper, idea, i) {
  for (const index of idea.lineIndices) {
    const line = lineAt(paper, index);
    line?.style.setProperty("--hl", highlight(i));
    line?.classList.add("hl");
    if (line) line.dataset.idea = i;
  }
}

// While "finding what matters": the sentence graph on the red margin line. A
// dot for every sentence (bigger = more central), arcs between sentences that
// share words (thicker = stronger), the strongest first.
export function drawGraph(paper, { links, importance }) {
  paper.querySelector(".graph")?.remove();
  const u = Number(paper.style.getPropertyValue("--u")) || 1;
  const x = Math.max(8 * u, LEFT - 9 * u);
  const widest = Math.max(6 * u, x - 6 * u);
  const y = (index) => FIRST + STEP * index + 35;
  const n = (value) => (value * u).toFixed(1);
  const arcs = links.map((link, order) => {
    const [a, b] = [y(link.from), y(link.to)];
    // further apart = wider arc, but it has to stay on the paper
    const bulge = Math.min(widest, 6 * u + Math.abs(b - a) * 0.35) * 1.3;
    const d = `M${x} ${a}C${x - bulge} ${a} ${x - bulge} ${b} ${x} ${b}`;
    const start = ((order / links.length) * 0.55 * 2.08).toFixed(2);
    const stroke = (width, opacity) => `<path pathLength="1" d="${d}" stroke-width="${n(width)}" opacity="${opacity.toFixed(2)}"/>`;
    return `<g style="--d:${start}s">${stroke(4 + 4 * link.strength, 0.1 + 0.15 * link.strength)}${stroke(1 + 1.5 * link.strength, 0.45 + 0.45 * link.strength)}</g>`;
  }).join("");
  const dots = Object.entries(importance).map(([index, k]) => {
    const dot = (radius, opacity) => `<circle cx="${x}" cy="${y(Number(index))}" r="${n(radius)}" opacity="${opacity.toFixed(2)}"/>`;
    const radius = 1.8 + 4.2 * k;
    return dot(radius * 2.2, 0.12 * k) + dot(radius, 0.55 + 0.45 * k);
  }).join("");
  paper.insertAdjacentHTML("beforeend", `<svg class="graph" aria-hidden="true">${arcs}${dots}</svg>`);
}

// ---------- feel the page ----------
/**
 * Run a finger over the page and hear the line under it; the key ideas pulse.
 * Only the height matters, so a finger anywhere along a line counts.
 */
export function feelPage(paper, { isOn, say }) {
  let current = null, leaving = 0;
  const outline = (line) => {
    paper.querySelectorAll(".felt").forEach((el) => el.classList.remove("felt"));
    line?.classList.add("felt");
  };
  const touch = (clientY) => {
    if (!isOn()) return;
    const lines = [...paper.querySelectorAll(".line")];
    if (!lines.length) return;
    const rect = paper.getBoundingClientRect();
    const row = ((clientY - rect.top) / rect.height * Number(paper.dataset.height) - FIRST) / STEP;
    const target = row < -0.05 ? "top" : row > lines.length + 0.25 ? "bottom" : Math.min(lines.length - 1, Math.max(0, Math.floor(row)));
    if (target === current) return;
    current = target;
    clearTimeout(leaving);
    const line = lines[target];
    outline(line);
    if (line) {
      const text = line.textContent.trim();
      const idea = line.dataset.idea;
      haptic(idea ? [22, 120, 14] : 8);
      say(idea ? `Key idea ${Number(idea) + 1}. ${text}` : text);
    } else {
      haptic([16, 60, 16]);
      const ideas = new Set(lines.map((l) => l.dataset.idea).filter(Boolean)).size;
      say(target === "top" ? "Top of the page." : `End of the page. ${lines.length} lines, ${ideas} key ideas.`);
    }
  };
  const lift = () => {
    current = null;
    // keep the outline while the line is still being read
    leaving = setTimeout(() => outline(null), 1500);
  };
  paper.addEventListener("pointerdown", (e) => { if (isOn()) paper.setPointerCapture?.(e.pointerId); touch(e.clientY); });
  paper.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || e.buttons) touch(e.clientY); });
  paper.addEventListener("pointerup", lift);
  paper.addEventListener("pointercancel", lift);
  // the page doesn't scroll away under the finger
  paper.addEventListener("touchmove", (e) => { if (isOn()) e.preventDefault(); }, { passive: false });
}
