// The page to write on (iPad), like NoteSketchView in the app: pens, a
// highlighter and an eraser in every size on black, white or cream paper.
// Apple Pencil writes and a finger scrolls; two fingers zoom.
import { esc, glassAlert, haptic, openPage, popMenu } from "./ui.js";
import * as D from "./data.js";
import * as I from "./ink.js";
import { dropPictures, forgetPage, keepPicture, loadPictures, pictureOf, smallOf } from "./pictures.js";
import { clean, strokeOf } from "./inkshapes.js";
import { cannotShow, keepPart, openPages, whichPart } from "./filepages.js";
import { openInkText } from "./notefind.js";
import { CALCULATOR, openCalculator } from "./calculator.js";
import { MIC, voiceTime } from "./voice.js";
import { pill as waiting } from "./pagetext.js";

const ICON = {
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4 4 8.5l4.5 4.5M4.5 8.5h9.3a5.2 5.2 0 0 1 0 10.4H10"/></svg>',
  redo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15.5 4 4.5 4.5-4.5 4.5M19.5 8.5h-9.3a5.2 5.2 0 0 0 0 10.4H14"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 20.5 10.3 7.2h3.4l4.1 13.3M8 14.9c2.4 1.7 5.6 1.7 8 0"/><path class="f" d="M10.3 7.7 12 2.3l1.7 5.4z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 17.2 6.8"/><path class="f" d="m18.3 4.2 1.5 1.5a.9.9 0 0 1 0 1.2l-.6.6-2.7-2.7.6-.6a.9.9 0 0 1 1.2 0zM4 20l1-2.8L6.8 19z"/></svg>',
  highlighter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 11.4 16 3.6a1.6 1.6 0 0 1 2.3 0l1.6 1.6a1.6 1.6 0 0 1 0 2.3l-7.8 7.8M8.2 11.4l3.9 3.9M8.2 11.4l-1.1 3.2-1.7 2.9 2.9-.4 2.2-1 1.6-.8M4 21h16"/></svg>',
  eraser: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.4a2 2 0 0 1 2.8 0l3.7 3.7a2 2 0 0 1 0 2.8l-8.3 8.3a2 2 0 0 1-2.8 0l-3.7-3.7a2 2 0 0 1 0-2.8zM9 8.9l6.5 6.5"/><path class="fill" d="M9 8.9l6.5 6.5 4.5-4.5a2 2 0 0 0 0-2.8l-3.7-3.7a2 2 0 0 0-2.8 0z"/></svg>',
  lasso: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.8 14.9c4.1-.4 7-2.6 7-5.4C20.8 6.4 17 4 12.2 4S3.5 6.4 3.5 9.5c0 2.3 2 4.2 5 5M9.3 16.2c-1.3-1.1-.6-3 1.3-3 2.6 0 4.1 2 3.5 3.9-.5 1.6-2.2 2.7-4.4 2.9"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  paper: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/></svg>',
  add: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5v15M4.5 12h15"/></svg>',
  photo: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6.6 19.2 4.1 9.9a2 2 0 0 1 1.4-2.4l11-3a2 2 0 0 1 2.4 1.4l.5 1.8"/><rect x="8.5" y="9.5" width="16" height="13" rx="2.4"/><circle class="f" cx="13" cy="13.8" r="1.5"/><path d="m9 21 4.2-3.6 2.4 1.9 4-4 4.6 4.4"/></svg>',
  camera: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5.7 8.6h3.1l1.5-2.3a1.6 1.6 0 0 1 1.3-.7h4.8a1.6 1.6 0 0 1 1.3.7l1.5 2.3h3.1a2.2 2.2 0 0 1 2.2 2.2v8.8a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2v-8.8a2.2 2.2 0 0 1 2.2-2.2z"/><circle cx="14" cy="14.9" r="4"/></svg>',
  sticky: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="4.5" y="5" width="19" height="18" rx="3"/><path d="M8.7 13.2h10.6M8.7 17.2h6.8"/><path class="f" d="M7.5 5h13a3 3 0 0 1 3 3v1.3h-19V8a3 3 0 0 1 3-3z"/></svg>',
  file: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M15.8 3.8H8.9a2.5 2.5 0 0 0-2.5 2.5v15.4a2.5 2.5 0 0 0 2.5 2.5h10.2a2.5 2.5 0 0 0 2.5-2.5V9.6zM15.8 3.8v5.8h5.8M10.4 14.6h7.2M10.4 18.6h7.2"/></svg>',
  calculator: CALCULATOR,
  ruler: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="2.5" y="9" width="23" height="10" rx="2"/><path d="M6.5 9.5v3.2M10.2 9.5v4.8M14 9.5v3.2M17.8 9.5v4.8M21.5 9.5v3.2"/></svg>',
  pages: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 16.5H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h5.5a2 2 0 0 1 2 2v.6"/><rect x="9.5" y="8" width="10.5" height="13" rx="2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.8 11.5A1.6 1.6 0 0 0 8.9 20h6.2a1.6 1.6 0 0 0 1.6-1.5L17.5 7M10.3 10.5v6M13.7 10.5v6"/></svg>',
};
const CHOICES = ["Cut", "Copy", "Duplicate", "Colour", "Text", "Delete"];   // what can be done with writing that's circled
const NAMES = { pen: "Pen", pencil: "Pencil", highlighter: "Highlighter", eraser: "Eraser", lasso: "Select" };
const capital = (word) => word[0].toUpperCase() + word.slice(1);
const HOLD = 450;         // how long the pen is held still for a clean line or shape
const ROOM = 8;           // between the writing that's circled and its frame
const MAX_ZOOM = 5;
const RULER = 120;        // how wide the ruler is on the screen
let clip = null;          // strokes that were cut or copied
let rounded = true;       // the browser gives the pen's place in whole points only (until it proves otherwise)
let feels = false;        // this pen says how hard it's pressed

/** `onPause` and `onDone` get the page and the title that was typed above it; `onText` gets words for the typed part of the note. `showing` is a place on it to open at, `recorder` the note's voice recorder. */
export function openInkPage({ title = "", ink, showing = null, recorder, onText, onPause, onDone }) {
  const kit = I.loadKit();
  let paper = ink ? { ...ink.paper } : I.lastPaper();
  let strokes = ink ? ink.strokes : [];
  let image = ink?.image || null;
  let items = ink?.items || [];          // pictures and sticky notes, the one on top last
  let chosen = null;                     // the one that was tapped: it can be moved, resized and changed
  const pictures = new Set(I.picturesOf(ink));   // every one that was on the page since it was opened
  let picture = null;                    // the image, ready to draw
  let fingerDraws = D.store.get("session.fingerDraws", true);
  let panel = null;
  let recolouring = false;               // the colours are out for the writing that's circled
  const past = [], future = [];
  let cleanup = () => {};
  const current = () => ({ paper, strokes, items, image });

  const page = openPage({
    title: title || "Write by hand", cover: true, className: "rounded ink-page",
    render(body) {
      body.innerHTML = `
        <header class="ap-bar"><button class="ap-back text ink-clear" type="button" data-ink="clear">Clear</button>
          <label class="ink-title"><input type="text" value="${esc(title)}" placeholder="Add a title" maxlength="120" enterkeyhint="done" autocomplete="off" aria-label="Title of the note">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 17.2 6.8"/><path class="f" d="m18.3 4.2 1.5 1.5a.9.9 0 0 1 0 1.2l-.6.6-2.7-2.7.6-.6a.9.9 0 0 1 1.2 0zM4 20l1-2.8L6.8 19z"/></svg></label>
          <span class="ap-right"><button class="ap-action icon" type="button" data-ink="voice" aria-label="Voice note">${MIC}</button><button class="ap-action" type="button" data-ink="done">Done</button></span></header>
        <div class="ink-stage" role="img" aria-label="Page to write on. Write with Apple Pencil or your finger.">
          <canvas class="ink-base"></canvas><canvas class="ink-live"></canvas><i class="ink-tip" hidden></i>
          <div class="ink-ruler" hidden><i></i><i></i><b></b></div></div>
        <button class="ink-pill ink-glass" type="button" data-pill="pages" hidden></button><button class="ink-pill ink-glass voice" type="button" data-pill="voice" aria-label="Stop recording" hidden><i></i><span></span></button>
        <div class="ink-dock"><div class="ink-panel ink-glass" hidden></div>
          <div class="ink-bar ink-glass"><div class="ink-favs" role="group" aria-label="Favourites" hidden></div><div class="ink-options"></div><div class="ink-tools" role="toolbar" aria-label="Writing tools"></div></div></div>
        <input type="file" accept="image/*" data-pick hidden><input type="file" accept="image/*" capture="environment" data-pick hidden><input type="file" data-pick="file" hidden>`;
    },
  });
  const $ = (selector) => page.body.querySelector(selector);
  const name = $(".ink-title input");
  const typed = () => name.value.trim();
  name.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } });
  const stage = $(".ink-stage"), base = $(".ink-base"), live = $(".ink-live"), tip = $(".ink-tip"), dock = $(".ink-dock");
  const g = base.getContext("2d", { alpha: false });
  const l = live.getContext("2d", { desynchronized: true });

  // ---------- the view: where the page is, and how far it's zoomed in ----------
  const view = { x: 0, y: 0, z: 1 };
  let W = 1, H = 1, ratio = 1;
  const usedTo = () => {
    let right = picture ? picture.x + picture.w : 0, bottom = picture ? picture.y + picture.h : 0;
    for (const stroke of strokes) { const s = I.shapeOf(stroke); right = Math.max(right, s.x1); bottom = Math.max(bottom, s.y1); }
    for (const i of items) { right = Math.max(right, i.x + i.w); bottom = Math.max(bottom, i.y + i.h); }
    return { right, bottom };
  };
  let sheet = 0, sheets = 1;             // which page is on the screen, and how many there are, when they're separate
  const pageSize = () => {
    const { right, bottom } = usedTo();
    if (paper.sheets) {
      // the last page is always an empty one
      sheets = bottom > 0 ? I.sheetAt(paper, bottom) + 2 : 1;
      return { w: paper.width || W, h: sheets * I.pitch(paper) };
    }
    // the page grows as it fills up; one written in landscape keeps its width
    return { w: Math.max(W, right + 24, I.hasColumns(paper) ? paper.width || 0 : 0), h: Math.max(H * 1.4, bottom + H * 0.6) };
  };
  // a separate page is never smaller than the screen is wide
  const least = () => (paper.sheets && paper.width ? W / paper.width : 1), most = () => least() * MAX_ZOOM;
  let size = { w: 1, h: 1 };
  const limits = () => ({ x: Math.max(0, size.w * view.z - W), y: Math.max(0, size.h * view.z + (kit.favourites.length ? 176 : 130) - H) });
  const toPage = (x, y) => ({ x: (x + view.x) / view.z, y: (y + view.y) / view.z });
  const place = (context) => context.setTransform(ratio * view.z, 0, 0, ratio * view.z, -view.x * ratio, -view.y * ratio);

  let hidden = null;    // strokes being moved: drawn on top meanwhile
  let lifted = null;    // and the picture or sticky note they're on
  let writing = null;   // the stroke being written: { look, pen, dry, done }
  const shown = () => ({ x: view.x / view.z, y: view.y / view.z, w: W / view.z, h: H / view.z });
  const seenIn = (area) => strokes.filter((stroke) => {
    if (hidden?.has(stroke)) return false;
    const s = I.shapeOf(stroke);
    return s.x1 >= area.x && s.x0 <= area.x + area.w && s.y1 >= area.y && s.y0 <= area.y + area.h;
  });
  function drawPage(area, seen) {
    I.drawPaperOn(g, paper, area);
    if (picture) g.drawImage(picture.canvas, picture.x, picture.y, picture.w, picture.h);
    for (const i of items) if (i.id !== lifted && i.x <= area.x + area.w && i.x + i.w >= area.x && i.y <= area.y + area.h && i.y + i.h >= area.y) I.drawItem(g, i, paper);
    for (const stroke of seen) I.drawStroke(g, stroke, paper);
  }
  function drawBase() {
    place(g);
    shot = null;
    clearTimeout(sharp);
    const area = shown();
    drawPage(area, seenIn(area));
    if (writing) for (const path of writing.dry) I.drawStroke(g, writing.look, paper, path);
  }

  // While a full page moves, what's on it moves along as a picture, and only
  // what comes into view is drawn. When it rests, all of it is drawn sharp.
  const FULL = 80;
  const spare = document.createElement("canvas");
  let shot = null, sharp = 0;      // the picture's place on the page: { x, y, w, h, z }
  function drawMoving() {
    const area = shown();
    const wide = shot && Math.min(area.x + area.w, shot.x + shot.w) - Math.max(area.x, shot.x);
    const high = shot && Math.min(area.y + area.h, shot.y + shot.h) - Math.max(area.y, shot.y);
    const covered = shot && wide > 0 && high > 0 ? (wide * high) / (area.w * area.h) : 0;
    if (covered < 0.4 || view.z > shot.z * 2) {
      const seen = seenIn(area);
      place(g);
      drawPage(area, seen);
      if (seen.length < FULL) { shot = null; return; }
      if (spare.width !== base.width || spare.height !== base.height) { spare.width = base.width; spare.height = base.height; }
      spare.getContext("2d", { alpha: false }).drawImage(base, 0, 0);
      shot = { ...area, z: view.z };
    } else {
      place(g);
      if (covered < 0.999) {
        const edge = 1 / view.z;   // the two parts overlap a little, so there's no line between them
        g.save();
        g.beginPath();
        g.rect(area.x, area.y, area.w, area.h);
        g.rect(shot.x + edge, shot.y + edge, shot.w - 2 * edge, shot.h - 2 * edge);
        g.clip("evenodd");
        drawPage(area, seenIn(area).filter((stroke) => { const s = I.shapeOf(stroke); return s.x0 < shot.x + edge || s.y0 < shot.y + edge || s.x1 > shot.x + shot.w - edge || s.y1 > shot.y + shot.h - edge; }));
        g.restore();
      }
      g.drawImage(spare, shot.x, shot.y, shot.w, shot.h);
    }
    clearTimeout(sharp);
    sharp = setTimeout(() => paint(true), 140);
  }
  // only the part that was drawn on is wiped, so a frame costs the same on a full page
  let wet = null;
  const clearLive = () => {
    l.setTransform(1, 0, 0, 1, 0, 0);
    if (wet) l.clearRect(wet.x, wet.y, wet.w, wet.h);
    wet = null;
    place(l);
  };
  const wetAll = () => { wet = { x: 0, y: 0, w: live.width, h: live.height }; };
  const wetBox = (b) => {
    const k = ratio * view.z, x = Math.floor(b.x0 * k - view.x * ratio) - 2, y = Math.floor(b.y0 * k - view.y * ratio) - 2;
    wet = { x, y, w: Math.ceil((b.x1 - b.x0) * k) + 5, h: Math.ceil((b.y1 - b.y0) * k) + 5 };
  };

  let frame = 0, baseDue = false, moving = false;
  const paint = (all = false) => {
    baseDue ||= all;
    request();
  };
  const paintMoving = () => { moving = true; request(); };
  const request = () => {
    // frames pause in a background tab: a timer keeps it going there
    frame ||= document.hidden ? setTimeout(flush, 16) : requestAnimationFrame(flush);
  };
  function flush() {
    frame = 0;
    if (baseDue) drawBase();
    else if (moving) drawMoving();
    baseDue = moving = false;
    drawLive();
    showSheet();
  }

  function fit() {
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // the page is measured as it stands, not on its way in
    W = stage.clientWidth; H = stage.clientHeight; ratio = Math.min(3, devicePixelRatio || 1);
    for (const canvas of [base, live]) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
    settle();
    if (ruler) { ruler.x = Math.min(W, ruler.x); ruler.y = Math.min(H, ruler.y); showRuler(); }
    paint(true);
  }
  let smallest = 1;
  const settle = () => {
    // columns are printed for the page's width; an empty page takes the screen's
    const full = view.z <= smallest + 0.01;
    if ((I.hasColumns(paper) || paper.sheets) && (!paper.width || (!strokes.length && !image && !items.length))) paper = { ...paper, width: Math.max(W, Math.ceil(usedTo().right) + 24) };
    smallest = least();
    if (full || view.z < smallest) view.z = smallest;
    size = pageSize();
    const max = limits();
    view.x = Math.min(max.x, Math.max(0, view.x)); view.y = Math.min(max.y, Math.max(0, view.y));
  };

  // ---------- steps to undo ----------
  function change(next, nextImage = image, nextItems = items) {
    past.push({ strokes, items, image, picture });
    if (past.length > 200) past.shift();
    future.length = 0;
    if (nextImage !== image) { image = nextImage; if (!image) picture = null; }
    strokes = next;
    lay(nextItems);
    shot = null;
    size = pageSize();
    refresh();
  }
  function step(from, to) {
    if (!from.length) return;
    haptic();
    to.push({ strokes, items, image, picture });
    const was = from.pop();
    ({ strokes, image, picture } = was);
    lay(was.items);
    if (image && !picture) showImage();
    selection = null; recolouring = false;
    settle();
    refresh();
    paint(true);
  }
  const undo = () => step(past, future);
  const redo = () => step(future, past);

  function lay(next) {
    items = next;
    for (const i of next) if (i.picture) pictures.add(i.picture);
    if (chosen && !next.some((i) => i.id === chosen)) chosen = null;
  }

  const showImage = () => I.pictureInk(image, paper).then((ready) => { picture = image ? ready : null; size = pageSize(); paint(true); }).catch(() => {});

  // ---------- writing ----------
  let ghosts = [];        // where the pen is about to be, drawn early
  let eraser = null;      // { at, before }
  let loop = null;        // the lasso's line
  let selection = null;   // { strokes: Set, dx, dy, box }
  let drag = null;

  const inkOf = (tool) => I.lookOf(tool, kit[tool]);
  // how wide the stroke is here: pressure, and a pencil on its side shades
  function force(e, tool) {
    if (tool === "highlighter" || e.pointerType !== "pen") return 1;
    // a pen says nothing (0) as it touches down and lifts, or it can't tell at all
    if (!e.pressure || e.type === "pointerup") return null;
    feels = true;
    const press = tool === "pencil" ? 0.55 + e.pressure * 0.9 : 0.5 + e.pressure;
    const lean = tool === "pencil" && e.altitudeAngle !== undefined ? Math.max(0, 0.85 - e.altitudeAngle) * 6 : 0;
    return Math.min(4, press + lean);
  }
  // a wet brush goes wide and pale the quicker it moves
  let pace = null;
  function brush(e, at) {
    const time = e.timeStamp, took = pace && e.type !== "pointerdown" ? time - pace.time : 0;
    if (!took) pace = pace && e.type !== "pointerdown" ? pace : { ...at, time, v: null };
    else {
      const v = (Math.hypot(at.x - pace.x, at.y - pace.y) / took) * 1000;
      pace = { ...at, time, v: pace.v === null ? v : pace.v + (v - pace.v) * Math.min(1, took / 60) };
    }
    const press = e.pointerType === "pen" && e.pressure ? 0.85 + 0.3 * e.pressure : 1;
    const f = press * (1 + Math.min(2000, Math.max(0, (pace.v ?? 300) - 300)) * 0.00042);
    // where it touched down, it didn't know yet how quick it would be
    if (writing?.pen.line.length === 1) writing.pen.line[0].f = f;
    return f;
  }
  const pointOf = (e, tool) => {
    if (e.pointerType === "pen" && (e.clientX % 1 || e.clientY % 1)) rounded = false;
    const at = edge ? byEdge(spot(e)) : spot(e);
    return { ...toPage(at.x, at.y), f: tool === "pen" && kit.pen.tip === "watercolour" ? brush(e, at) : force(e, tool) };
  };
  // full ink can go on the page piece by piece as it settles; see-through ink is drawn in one go
  const inPieces = (look) => look.k === "pen" && look.o >= 1 && !look.t;
  const PIECE = 24;
  function dryUp() {
    const { look, pen, dry, done } = writing;
    // the last point stays wet: the next one still bends the line there
    const to = pen.line.length - 2;
    if (!inPieces(look) || to - done < PIECE) return;
    const { path } = I.pieceOf(look, pen.line, done, to);
    place(g);
    I.drawStroke(g, look, paper, path);
    dry.push(path);
    writing.done = to;
  }
  let corner = { x: 0, y: 0 };

  // Held still at the end of a line or a shape, the pen gets a clean one. One step to undo.
  let still = 0, rests = null;
  function watch(e) {
    if (edge) return;      // the ruler has made it straight
    const at = spot(e);
    if (rests && Math.hypot(at.x - rests.x, at.y - rests.y) <= 3.5) return;
    clearTimeout(still);
    if (rests) still = setTimeout(tidy, HOLD);
    rests = at;
  }
  function tidy() {
    if (!writing) return;
    const { look, pen } = writing, points = [...pen.line, ...pen.tail()];
    const shape = clean(points, look.k === "highlighter");
    if (!shape) return;
    writing = null; ghosts = [];
    const press = points.map((p) => p.f).sort((a, b) => a - b)[points.length >> 1];
    change([...strokes, { ...look, points: strokeOf(shape, press) }]);
    haptic();
    paint(true);
  }

  function begin(e) {
    rests = null;
    corner = stage.getBoundingClientRect();
    if (panel) openPanel(null);
    edge = I.writes(kit.tool) ? edgeAt(spot(e)) : null;
    const at = pointOf(e, kit.tool), item = chosenItem();
    if (I.writes(kit.tool)) {
      const pen = I.follow({ zoom: view.z, rounded: e.pointerType !== "pen" || rounded });
      const look = inkOf(kit.tool);
      // the nib lies the way the pencil leans
      if (look.t === "fountain" && e.pointerType === "pen" && e.azimuthAngle) look.a = Math.round(e.azimuthAngle * 100) / 100;
      writing = { look, pen, dry: [], done: 0 };
      pen.add(at.f === null && feels ? { ...at, f: 0.6 } : at);
    }
    else if (kit.tool === "eraser") { eraser = { at, before: strokes, image }; rub(at, at); }
    else if (item && (onHandle(item, at) || onItem(item, at, 8 / view.z))) carry = { item, from: at, grows: onHandle(item, at), dx: 0, dy: 0, k: 1, moved: false, riders: new Set(ridersOn(item)) };
    else if (selection && byCorner(at)) drag = { from: at, moved: false, grows: true };
    else if (selection && inside(at)) drag = { from: at, moved: false };
    else { selection = null; recolouring = false; chosen = null; loop = [at]; }
    paint(!!eraser);
  }
  function move(e) {
    const events = e.getCoalescedEvents?.() || [];
    for (const step_ of events.length ? events : [e]) {
      const at = pointOf(step_, kit.tool);
      if (writing) {
        writing.pen.add(at);
      } else if (eraser) { rub(eraser.at, at); eraser.at = at; }
      else if (loop) loop.push(at);
      else if (carry) carryTo(at);
      else if (drag) {
        const dx = at.x - drag.from.x, dy = at.y - drag.from.y;
        if (drag.grows) {
          const { x0, y0, x1, y1 } = selection.box, w = x1 - x0, h = y1 - y0;
          selection.k = Math.min(5, Math.max(0.25, ((w + dx) * w + (h + dy) * h) / (w * w + h * h)));
        } else { selection.dx = dx; selection.dy = dy; }
        if (!drag.moved && Math.hypot(dx, dy) * view.z > 5) { drag.moved = true; hidden = selection.strokes; paint(true); }
      }
    }
    if (writing) {
      if (e.type === "pointermove") watch(e);
      dryUp();
      const soon = (e.getPredictedEvents?.() || []).filter((x) => x.timeStamp - e.timeStamp < 18);
      ghosts = soon.length ? soon.map((x) => pointOf(x, kit.tool)) : e.pointerType === "pen" && e.type === "pointermove" ? writing.pen.ahead() : [];
    }
    paint();
  }
  function finish(cancelled = false) {
    clearTimeout(still);
    if (writing) {
      const { look, pen, dry, done } = writing;
      const points = [...pen.line, ...pen.tail()];
      writing = null; ghosts = [];
      if (!cancelled) {
        const kept = look.k === "highlighter" ? I.straighten(points, look.w) : points;
        const stroke = { ...look, points: I.simplify(kept, 0.1 / view.z) };
        change([...strokes, stroke]);
        place(g);
        // the very line that was there under the pen, so nothing jumps when it lifts
        I.drawStroke(g, look, paper, I.pieceOf(look, kept, done).path);
      } else if (dry.length) paint(true);
    } else if (eraser) {
      const { before, image: was } = eraser;
      eraser = null;
      const now = strokes, nowImage = image;
      if (now !== before || nowImage !== was) {
        strokes = before; image = was;
        if (!cancelled) change(now, nowImage);
        paint(true);
      }
    } else if (loop) {
      const line = loop;
      loop = null;
      if (!cancelled) circle(line);
    } else if (carry) {
      const { item, moved, riders } = carry, to = placeOf(carry);
      carry = null; hidden = null; lifted = null;
      if (moved && !cancelled) {
        // with what's written on it
        change(strokes.map((s) => (riders.has(s) ? { ...s, w: s.w * to.k, points: s.points.map((p) => ({ ...p, ...to.at(p) })) } : s)), image,
          items.map((i) => (i.id === item.id ? { ...i, ...to.at(i), w: i.w * to.k, h: i.h * to.k } : i)));
        haptic();
      } else if (!moved && !cancelled && item.kind === "sticky") typeOn(item);
      paint(true);
    } else if (drag) {
      const { moved } = drag;
      drag = null;
      hidden = null;
      if (moved && !cancelled) {
        // moved, or grown from its top left corner
        const { dx, dy, k, box } = selection;
        exchange((s) => ({ ...s, w: s.w * k, points: s.points.map((p) => ({ ...p, x: box.x0 + (p.x - box.x0) * k + dx, y: box.y0 + (p.y - box.y0) * k + dy })) }));
      } else if (moved) { selection.dx = selection.dy = 0; selection.k = 1; paint(true); }
      else if (!cancelled) menu();
    }
    edge = null;
    showChosen();
    paint();
  }

  // ---------- pictures and sticky notes ----------
  let carry = null;       // the one that's being moved or resized: { item, from, dx, dy, k, riders }
  const chosenItem = () => items.find((i) => i.id === chosen);
  const onItem = (i, p, room = 0) => p.x > i.x - room && p.x < i.x + i.w + room && p.y > i.y - room && p.y < i.y + i.h + room;
  const onHandle = (i, p) => Math.hypot(p.x - i.x - i.w - ROOM, p.y - i.y - i.h - ROOM) * view.z < 24;
  // the page of a file is what's written on: it's never picked up
  const itemAt = (p) => items.findLast((i) => i.kind !== "page" && onItem(i, p));
  // what's written on it by hand goes where it goes
  const ridersOn = (item) => strokes.filter((stroke) => { const s = I.shapeOf(stroke); return onItem(item, { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2 }); });
  const placeOf = ({ item, dx, dy, k }) => ({ k, at: (p) => ({ x: item.x + (p.x - item.x) * k + dx, y: item.y + (p.y - item.y) * k + dy }) });
  function carryTo(at) {
    const { item, from } = carry, dx = at.x - from.x, dy = at.y - from.y;
    if (!carry.moved) {
      if (Math.hypot(dx, dy) * view.z <= 5) return;
      carry.moved = true; hidden = carry.riders; lifted = item.id;
      haptic();
      paint(true);
    }
    const { x, y, w, h } = item;
    if (carry.grows) carry.k = Math.min(6, Math.max(40 / Math.min(w, h), ((w + dx) * w + (h + dy) * h) / (w * w + h * h)));
    else {
      // its middle stays on the page
      const inside_ = (v, half, end) => Math.min(end - half, Math.max(-half, v));
      carry.dx = inside_(dx, x + w / 2, size.w); carry.dy = inside_(dy, y + h / 2, size.h);
    }
  }
  function choose(id) {
    if (chosen !== id) haptic();
    chosen = id; selection = null; recolouring = false;
    if (panel) openPanel(null);
    if (kit.tool !== "lasso") { kit.tool = "lasso"; I.saveKit(kit); drawBar(false); } else showChosen();
    paint();
  }
  // the middle of what's on the screen, a little above its center
  const middleFor = (w, h) => { const at = toPage(W / 2, H * 0.42); return { x: Math.max(16, at.x - w / 2), y: Math.max(16, at.y - h / 2) }; };
  const newId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  function put(item) {
    const it = { id: newId(), ...middleFor(item.w, item.h), ...item };
    // the next one lands a little to the side, so both can be seen
    while (items.some((i) => Math.abs(i.x - it.x) < 8 && Math.abs(i.y - it.y) < 8)) { it.x += 24; it.y += 24; }
    change(strokes, image, [...items, it]);
    choose(it.id);
    paint(true);
    return it;
  }
  async function addPicture(file) {
    try {
      const { id, w, h } = await keepPicture(file);
      // as big as it is, but never more than about half of the screen
      const fit = Math.min(1, (W * 0.45) / view.z / w, (H * 0.5) / view.z / h);
      put({ kind: "picture", w: Math.round(w * fit), h: Math.round(h * fit), picture: id });
    } catch { glassAlert({ title: "That picture couldn’t be opened", message: "Try another one, or take a photo of it." }); }
  }
  const addSticky = (text = "") => put({ kind: "sticky", w: 200, h: 200, text, shade: items.findLast((i) => i.kind === "sticky")?.shade ?? 0 });
  // the pages of a file come after the one on the screen, or on it when it's empty
  async function addFile(file) {
    const busy = waiting("Adding the pages…");
    let pages = null;
    try { pages = await openPages({ name: file.name, file }); } catch { /* not a file it can show */ }
    busy.close();
    if (!pages) { cannotShow(); return; }
    const part = await whichPart(pages.count);
    if (part < 0 || !page.page.isConnected) return;
    const adding = waiting("Adding the pages…");
    try {
      const kept = await keepPart(pages, part);
      if (!page.page.isConnected) { dropPictures(kept.map((k) => k.picture)); return; }
      const wasLong = !paper.sheets;
      if (wasLong) { paper = { ...paper, sheets: true, width: paper.width || size.w }; showSheet(); }
      const next = I.insertPages({ paper, strokes, items, image }, kept, wasLong ? I.sheetAt(paper, (view.y + H * 0.4) / view.z) : sheet);
      haptic(20);
      change(next.strokes, image, next.items);
      settle();
      paint(true);
      turnTo(next.first);
    } catch { glassAlert({ title: "There’s no room left in this browser", message: "These pages couldn’t be added. Delete a note you no longer need, then try again." }); } finally { adding.close(); }
  }
  // Only the pages of a file that are near the screen are kept in the memory.
  const coming = new Set();
  function bring() {
    const top = view.y / view.z, high = H / view.z;
    for (const i of items) {
      if (i.kind !== "page") continue;
      const away = Math.max(i.y - (top + high), top - (i.y + i.h));
      if (away > high * 3) forgetPage(i.picture);
      else if (away < high && !pictureOf(i.picture) && !coming.has(i.picture)) {
        coming.add(i.picture);
        loadPictures([i.picture]).then(() => { if (pictureOf(i.picture)) { coming.delete(i.picture); paint(true); } });
      }
    }
  }
  // the row of pages shows them all, small: each comes, is drawn and goes again
  async function bringSmall() {
    for (const i of items.filter((i) => i.kind === "page" && !smallOf(i.picture))) {
      if (panel !== "pages" || !page.page.isConnected) return;
      const was = pictureOf(i.picture);
      await loadPictures([i.picture]);
      if (!was && !coming.has(i.picture)) forgetPage(i.picture);
      const n = I.sheetAt(paper, i.y + i.h / 2), spot = panelBox.querySelectorAll(".ink-sheets i")[n];
      if (panel === "pages" && spot) spot.replaceChildren(I.sheetThumb(current(), picture, n, 168));
    }
  }
  let calculator = null;
  function toggleCalculator() {
    if (calculator) { calculator.close(); return; }
    calculator = openCalculator({ host: page.body, className: "on-ink", addTitle: "Add as a sticky note", onAdd: (text) => addSticky(text), onClose: () => { calculator = null; } });
  }
  function edit(id, fields) {
    const was = items.find((i) => i.id === id);
    if (!was || Object.keys(fields).every((k) => was[k] === fields[k])) return;
    change(strokes, image, items.map((i) => (i.id === id ? { ...i, ...fields } : i)));
    paint(true);
  }
  function twin(item) {
    haptic();
    const copy = { ...item, id: newId(), x: item.x + 24, y: item.y + 24 };
    change([...strokes, ...copyOf(ridersOn(item), 24, 24)], image, [...items, copy]);
    chosen = copy.id;
    showChosen();
    paint(true);
  }
  function removeItem(item) {
    haptic();
    const gone = new Set(ridersOn(item));
    change(strokes.filter((s) => !gone.has(s)), image, items.filter((i) => i.id !== item.id));
    paint(true);
  }
  const stickyColours = (on) => I.STICKY.map((label, i) => `<button type="button" class="ink-sticky-colour" data-shade="${i}" aria-label="${label}" aria-pressed="${on === i}"><i style="background:${I.stickyColor(i, paper)}"></i></button>`).join("");
  /** The sticky note, big enough to type on, above the keyboard. */
  function typeOn(item) {
    let { shade } = item;
    const box = document.createElement("div");
    box.className = "ink-typing";
    box.innerHTML = `<div class="ink-note" role="dialog" aria-label="Sticky note"><header>${stickyColours(shade)}<button type="button" class="done">Done</button></header><textarea maxlength="600" aria-label="Sticky note">${esc(item.text)}</textarea></div>`;
    const note = box.firstChild, area = note.querySelector("textarea");
    const dress = () => { note.style.setProperty("--paper", I.stickyColor(shade, paper)); note.style.setProperty("--pen", I.stickyInk(paper)); note.querySelectorAll("[data-shade]").forEach((b, i) => b.setAttribute("aria-pressed", i === shade)); };
    const close = () => { edit(item.id, { text: area.value.trim(), shade }); area.blur(); box.classList.add("out"); setTimeout(() => box.remove(), 180); };
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-shade]");
      if (b) { haptic(); shade = Number(b.dataset.shade); dress(); area.focus(); } else if (e.target === box || e.target.closest(".done")) close();
    });
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
    dress();
    page.body.append(box);
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }

  // ---------- the ruler ----------
  // It lies on the screen, not on the page: a finger moves it, two turn it, and
  // a line that starts by its edge runs along it.
  let ruler = null;       // { x, y, a }: its middle, and how far it's turned
  let edge = null;        // the side of it that's being drawn along
  const holds = new Map();
  let turn = null;
  const rulerBox = $(".ink-ruler");
  function showRuler() {
    rulerBox.hidden = !ruler;
    if (!ruler) return;
    const wide = Math.hypot(W, H) * 2;
    rulerBox.style.cssText = `width:${wide}px;height:${RULER}px;transform:translate(${ruler.x - wide / 2}px,${ruler.y - RULER / 2}px) rotate(${ruler.a}rad)`;
    const degrees = Math.round((ruler.a * 180) / Math.PI) % 180;
    rulerBox.querySelector("b").textContent = `${Math.abs(degrees > 90 ? degrees - 180 : degrees < -90 ? degrees + 180 : degrees)}°`;
  }
  const fromRuler = (p) => { const dx = p.x - ruler.x, dy = p.y - ruler.y, c = Math.cos(ruler.a), n = Math.sin(ruler.a); return { along: dx * c + dy * n, off: dy * c - dx * n }; };
  const onRuler = (p) => ruler && Math.abs(fromRuler(p).off) < RULER / 2;
  const edgeAt = (p) => { if (!ruler) return null; const { off } = fromRuler(p); return Math.abs(off) < RULER / 2 + 22 ? { side: off < 0 ? -1 : 1, off: RULER / 2 + (inkOf(kit.tool).w * view.z) / 2 } : null; };
  const byEdge = (p) => { const { along } = fromRuler(p), off = edge.side * edge.off, c = Math.cos(ruler.a), n = Math.sin(ruler.a); return { x: ruler.x + along * c - off * n, y: ruler.y + along * n + off * c }; };
  function grabRuler() {
    const [a, b] = [...holds.values()];
    turn = { x: b ? (a.x + b.x) / 2 : a.x, y: b ? (a.y + b.y) / 2 : a.y, a: b ? Math.atan2(b.y - a.y, b.x - a.x) : 0, was: { ...ruler } };
    rulerBox.classList.toggle("turning", !!b);
  }
  function moveRuler() {
    const [a, b] = [...holds.values()], { was } = turn;
    const x = b ? (a.x + b.x) / 2 : a.x, y = b ? (a.y + b.y) / 2 : a.y;
    const by = b ? Math.atan2(b.y - a.y, b.x - a.x) - turn.a : 0, c = Math.cos(by), n = Math.sin(by);
    // it turns around the fingers, and rests at every eighth of a turn
    const dx = was.x - turn.x, dy = was.y - turn.y, step_ = Math.PI / 4, near = Math.round((was.a + by) / step_) * step_;
    ruler = { x: Math.min(W, Math.max(0, x + dx * c - dy * n)), y: Math.min(H, Math.max(0, y + dx * n + dy * c)), a: b && Math.abs(was.a + by - near) < 0.03 ? near : was.a + by };
    showRuler();
  }
  function toggleRuler() {
    ruler = ruler ? null : { x: H * 0.4, y: H * 0.4, a: Math.PI / 4 };
    showRuler();
  }

  // ---------- one page under another ----------
  const pill = $('[data-pill="pages"]');
  function showSheet() {
    bring();
    pill.hidden = !paper.sheets;
    if (!paper.sheets) { pill.shows = ""; return; }
    sheet = Math.min(sheets - 1, I.sheetAt(paper, (view.y + H * 0.4) / view.z));
    const shows = `${sheet + 1} of ${sheets}`;
    if (pill.shows === shows) return;
    pill.shows = shows;
    pill.innerHTML = `${ICON.pages}<span>${shows}</span>`;
    pill.setAttribute("aria-label", `Page ${shows}. Shows all pages`);
    if (panel === "pages") drawPanel();
  }
  function turnTo(n) {
    // what was chosen stays behind on its page
    if (chosen) { chosen = null; drawLive(); drawBar(); }
    stopGlide();
    const from = view.y, to = Math.min(limits().y, n * I.pitch(paper) * view.z), start = performance.now();
    if (document.body.classList.contains("calm") || document.hidden) { view.y = to; paint(true); return; }
    const next = (now) => {
      const t = Math.min(1, (now - start) / 380);
      view.y = from + (to - from) * (1 - (1 - t) ** 3);
      drawMoving(); drawLive(); showSheet();
      glide = t < 1 ? requestAnimationFrame(next) : 0;
    };
    glide = requestAnimationFrame(next);
  }
  function changeSheets(make, n) {
    const next = make({ paper, strokes, items }, n);
    change(next.strokes, image, next.items);
    settle();
    paint(true);
  }

  // ---------- rubbing out ----------
  const away = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy;
    const t = d ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / d)) : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  function rub(a, b) {
    const precise = kit.eraser.precise;
    const r = (precise ? kit.eraser.width / 2 : 6) / view.z;
    const box = { x0: Math.min(a.x, b.x) - r, x1: Math.max(a.x, b.x) + r, y0: Math.min(a.y, b.y) - r, y1: Math.max(a.y, b.y) + r };
    let touched = false;
    const left = [];
    for (const s of strokes) {
      const shape = I.shapeOf(s);
      if (shape.x1 < box.x0 || shape.x0 > box.x1 || shape.y1 < box.y0 || shape.y0 > box.y1) { left.push(s); continue; }
      const curve = I.curveOf(s.points, Math.min(2, r / 3));
      const close = precise ? r : r + s.w / 2;
      const out = curve.map((p) => away(p, a, b) > close);
      if (out.every(Boolean)) { left.push(s); continue; }
      touched = true;
      if (!precise) continue;
      // what's left on both sides of the eraser goes on as strokes of its own
      let run = [];
      const keep = () => { if (run.length > 1) left.push({ ...s, points: I.simplify(run, 0.15) }); run = []; };
      curve.forEach((p, i) => (out[i] ? run.push(p) : keep()));
      keep();
    }
    // a picture from before goes as a whole
    if (!precise && picture && b.x > picture.x && b.x < picture.x + picture.w && b.y > picture.y && b.y < picture.y + picture.h) { image = null; picture = null; touched = true; }
    if (touched) { strokes = left; paint(true); }
  }

  // ---------- selecting ----------
  function circle(line) {
    // a tap takes hold of a picture or a sticky note
    if (line.every((p) => Math.hypot(p.x - line[0].x, p.y - line[0].y) * view.z < 6)) {
      const item = itemAt(line[0]);
      if (item) choose(item.id); else if (clip) menu(line[0]);
      return;
    }
    if (line.length < 4) return;
    const within = (p) => {
      let odd = false;
      for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
        const a = line[i], b = line[j];
        if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
      }
      return odd;
    };
    const found = strokes.filter((s) => { const { curve } = I.shapeOf(s); return curve.filter(within).length > curve.length / 2; });
    if (found.length) { haptic(); select(found); }
  }
  /** The circled strokes, each for another one in its place. */
  function exchange(other) {
    const next = new Map([...selection.strokes].map((s) => [s, other(s)]));
    change(strokes.map((s) => next.get(s) || s));
    select([...next.values()]);
    paint(true);
  }
  function select(list) {
    const boxes = list.map(I.shapeOf);
    selection = {
      strokes: new Set(list), dx: 0, dy: 0, k: 1,
      box: { x0: Math.min(...boxes.map((b) => b.x0)) - ROOM, y0: Math.min(...boxes.map((b) => b.y0)) - ROOM, x1: Math.max(...boxes.map((b) => b.x1)) + ROOM, y1: Math.max(...boxes.map((b) => b.y1)) + ROOM },
    };
  }
  const byCorner = (p) => Math.hypot(p.x - selection.box.x1, p.y - selection.box.y1) * view.z < 24;
  // a single word is small under a finger: there's room around it to take hold of
  const inside = (p) => {
    const { x0, x1, y0, y1 } = selection.box, room = (from, to) => Math.max(6, (56 / view.z - (to - from)) / 2);
    const x = room(x0, x1), y = room(y0, y1);
    return p.x > x0 - x && p.x < x1 + x && p.y > y0 - y && p.y < y1 + y;
  };
  // copies land a little to the side, so both can be seen
  const copyOf = (list, dx, dy) => list.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) }));
  function add(list) { change([...strokes, ...list]); select(list); paint(true); }
  function drop() { change(strokes.filter((s) => !selection.strokes.has(s))); selection = null; recolouring = false; paint(true); }
  // `at` is where to paste: where the page was tapped, or the middle of what's on the screen
  function act(what, at) {
    const chosen = selection ? strokes.filter((s) => selection.strokes.has(s)) : [];
    if (what === "Colour") { recolouring = true; drawBar(false); return; }
    if (what === "Text") { openInkText({ strokes: chosen, onAdd: onText }); return; }
    if (what === "Copy" || what === "Cut") clip = chosen;
    if (what === "Cut" || what === "Delete") drop();
    if (what === "Duplicate") add(copyOf(chosen, 24, 24));
    if (what === "Copy") { selection = null; paint(); }
    if (what === "Paste") {
      const s = clip.map(I.shapeOf), x0 = Math.min(...s.map((x) => x.x0)), y0 = Math.min(...s.map((x) => x.y0));
      const to = at || toPage(Math.max(24, (W - (Math.max(...s.map((x) => x.x1)) - x0) * view.z) / 2), H * 0.3);
      add(copyOf(clip, to.x - x0, to.y - y0));
    }
    showChosen();
  }
  function menu(at) {
    const box = selection ? selection.box : { x0: at.x, x1: at.x, y0: at.y, y1: at.y };
    const anchor = document.createElement("i");
    anchor.className = "ink-anchor";
    anchor.style.cssText = `left:${((box.x0 + box.x1) / 2) * view.z - view.x}px;top:${box.y0 * view.z - view.y}px;height:${(box.y1 - box.y0) * view.z}px`;
    stage.append(anchor);
    popMenu(anchor, (selection ? CHOICES : ["Paste"]).map((label) => ({ label, danger: label === "Delete", on: () => act(label, at) })), { width: 200, align: "center" });
    anchor.remove();
  }

  function drawLive() {
    clearLive();
    // on light paper the highlighter darkens what it covers while it's being drawn too
    const blend = writing?.look.k === "highlighter" && !I.isDark(paper) ? "multiply" : "";
    if (live.style.mixBlendMode !== blend) live.style.mixBlendMode = blend;
    if (writing) {
      const { look, pen, done } = writing;
      const from = Math.max(0, done - 1), f = pen.line.at(-1)?.f ?? 1;
      const points = [...pen.line.slice(from), ...pen.tail(), ...ghosts.map((p) => ({ ...p, f: p.f ?? f }))];
      const piece = I.pieceOf(look, points, done - from);
      I.drawStroke(l, look, paper, piece.path);
      wetBox(piece);
    }
    const item = carry?.item || chosenItem();
    if (loop || selection || item) wetAll();
    const dash = () => { l.strokeStyle = I.isDark(paper) ? "rgba(255,255,255,.75)" : "rgba(0,0,0,.55)"; l.lineWidth = 1.5 / view.z; l.setLineDash([6 / view.z, 5 / view.z]); l.stroke(); l.setLineDash([]); };
    // the handle that resizes it
    const handle = (x, y) => { l.beginPath(); l.arc(x, y, 8 / view.z, 0, Math.PI * 2); l.fillStyle = "#7a51be"; l.fill(); l.strokeStyle = "#fff"; l.lineWidth = 2 / view.z; l.stroke(); };
    if (item) {
      const { k, at } = carry ? placeOf(carry) : { k: 1, at: (p) => p }, { x, y } = at(item), w = item.w * k, h = item.h * k;
      if (lifted) {
        I.drawItem(l, { ...item, x, y, w, h }, paper);
        l.save(); l.translate(x, y); l.scale(k, k); l.translate(-item.x, -item.y);
        for (const s of strokes) if (carry.riders.has(s)) I.drawStroke(l, s, paper);
        l.restore();
      }
      l.beginPath(); l.roundRect(x - ROOM, y - ROOM, w + 2 * ROOM, h + 2 * ROOM, 12 / view.z); dash();
      handle(x + w + ROOM, y + h + ROOM);
    }
    if (loop) { l.beginPath(); loop.forEach((p, i) => (i ? l.lineTo(p.x, p.y) : l.moveTo(p.x, p.y))); dash(); }
    if (selection) {
      const { box, dx, dy, k } = selection, w = (box.x1 - box.x0) * k, h = (box.y1 - box.y0) * k;
      if (hidden) { l.save(); l.translate(box.x0 + dx, box.y0 + dy); l.scale(k, k); l.translate(-box.x0, -box.y0); for (const s of strokes) if (hidden.has(s)) I.drawStroke(l, s, paper); l.restore(); }
      l.beginPath(); l.roundRect(box.x0 + dx, box.y0 + dy, w, h, Math.min(12 / view.z, w / 2, h / 2)); dash();
      handle(box.x0 + dx + w, box.y0 + dy + h);
    }
  }

  // ---------- pens, palms and fingers ----------
  let writer = null;              // the pointer that's writing
  let penAt = -1e9;               // when a pen was last on the page
  const fingers = new Map();
  let pinch = null, glide = 0, speed = null, rest = 0;
  const SLOP = 9;                 // how far a finger goes before the page moves with it
  const PALM = 70;                // wider than a fingertip: the side of a hand

  const stopGlide = () => { cancelAnimationFrame(glide); glide = 0; };
  // past its edge, or its smallest and biggest size, the page only gives a little, then springs back
  const give = (v, end, share = 0.35) => (v < 0 ? v * share : v > end ? end + (v - end) * share : v);
  const zoomGive = (z, low = 0.3, high = 0.15) => (z < least() ? least() - (least() - z) * low : z > most() ? most() + (z - most()) * high : z);
  const inRange = (v, end) => Math.min(end, Math.max(0, v));
  let middle = { x: 0, y: 0 };    // what stays in its place while the page is zoomed
  const startPinch = () => {
    const [a, b] = [...fingers.values()];
    speed = null;
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: false };
  };
  const spot = (e) => ({ x: e.clientX - corner.x, y: e.clientY - corner.y });

  function down(e) {
    if (e.pointerType === "mouse" && e.button) return;
    e.preventDefault();
    corner = stage.getBoundingClientRect();
    tip.hidden = true;
    if (document.activeElement === name) name.blur();
    try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (e.pointerType === "touch") {
      // a hand resting on the page while the pen writes
      if (writer?.type === "pen" || e.timeStamp - penAt < 500) return;
      if (penAt > 0 && Math.max(e.width, e.height) > PALM) return;
      if (holds.size === 1 || (!fingers.size && !holds.size && onRuler(spot(e)))) { holds.set(e.pointerId, spot(e)); grabRuler(); return; }
      if (holds.size) return;
      stopGlide();
      fingers.set(e.pointerId, spot(e));
      if (fingers.size === 2) {
        if (writer) { finish(true); writer = null; }
        startPinch();
        return;
      }
      if (fingers.size > 2) return;
      // with the lasso in hand a finger circles and drags too; two fingers still move the page
      if (!fingerDraws && kit.tool !== "lasso") { speed = { x: 0, y: 0, t: e.timeStamp, from: spot(e) }; return; }
    }
    if (e.pointerType === "pen") {
      penAt = e.timeStamp;
      // from now on the pencil writes and a finger scrolls, unless it was set otherwise
      if (fingerDraws && D.store.get("session.fingerDraws", null) === null) { fingerDraws = false; D.store.set("session.fingerDraws", false); }
      fingers.clear(); pinch = null;
      if (writer) finish(true);
    } else if (writer) return;
    else if (onRuler(spot(e))) { holds.set(e.pointerId, spot(e)); grabRuler(); return; }
    // writing on a page that's still springing back: it's there at once
    stopGlide();
    view.z = Math.min(most(), Math.max(least(), view.z));
    const was = `${view.x} ${view.y}`;
    settle();
    if (was !== `${view.x} ${view.y}`) paint(true);
    writer = { id: e.pointerId, type: e.pointerType, at: spot(e) };
    // the glass over the page rests while there's writing: blurring what's under it every frame takes from the pen's
    clearTimeout(rest);
    dock.classList.add("still");
    begin(e);
    if (eraser) hover(e);
  }
  function moved(e) {
    if (holds.has(e.pointerId)) { holds.set(e.pointerId, spot(e)); moveRuler(); return; }
    if (writer?.id === e.pointerId) { if (e.pointerType === "pen") penAt = e.timeStamp; move(e); if (eraser) hover(e); return; }
    if (e.pointerType !== "touch") { hover(e); return; }
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = spot(e);
    fingers.set(e.pointerId, now);
    if (pinch && fingers.size >= 2) {
      const [a, b] = [...fingers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (!pinch.on) {
        // a resting hand trembles: the page only moves once the fingers really do
        if (Math.abs(d - pinch.d) < SLOP && Math.hypot(middle.x - pinch.x, middle.y - pinch.y) < SLOP) return;
        // caught while it springs back: it goes on from where it is
        const end = limits();
        pinch = { d, z: zoomGive(view.z, 1 / 0.3, 1 / 0.15), on: true, at: { x: (give(view.x, end.x, 1 / 0.35) + middle.x) / view.z, y: (give(view.y, end.y, 1 / 0.35) + middle.y) / view.z } };
      }
      view.z = zoomGive((pinch.z * d) / pinch.d);
      const max = limits();
      view.x = give(pinch.at.x * view.z - middle.x, max.x); view.y = give(pinch.at.y * view.z - middle.y, max.y);
    } else if (speed) {
      if (speed.from) {
        if (Math.hypot(now.x - speed.from.x, now.y - speed.from.y) < SLOP) return;
        speed.from = null;
        speed.t = e.timeStamp;
        return;
      }
      const max = limits();
      const pull = (v, d, end) => { const next = v + d; return next < 0 || next > end ? v + d * 0.35 : next; };
      view.x = max.x ? pull(view.x, was.x - now.x, max.x) : 0;
      view.y = pull(view.y, was.y - now.y, max.y);
      const dt = Math.max(1, e.timeStamp - speed.t);
      speed = { x: 0.6 * speed.x + (0.4 * (was.x - now.x)) / dt, y: 0.6 * speed.y + (0.4 * (was.y - now.y)) / dt, t: e.timeStamp };
    }
    paintMoving();
  }
  function up(e, cancelled = false) {
    if (holds.delete(e.pointerId)) { if (holds.size) grabRuler(); else rulerBox.classList.remove("turning"); return; }
    if (writer?.id === e.pointerId) {
      const { type, at } = writer;
      if (type === "pen") penAt = e.timeStamp;
      writer = null;
      clearTimeout(rest);
      rest = setTimeout(() => dock.classList.remove("still"), 1500);
      if (!cancelled) move(e);
      if (type !== "mouse") tip.hidden = true;
      // iPadOS takes the pen away for its own swipe from a corner; anything else that was written stays
      const swipe = at.y > H - 40 && (at.x < 40 || at.x > W - 40);
      finish(cancelled && !(type === "pen" && writing && !swipe));
    }
    if (!fingers.delete(e.pointerId)) return;
    if (pinch) {
      if (fingers.size >= 2) { startPinch(); return; }     // one of three went: the other two go on from here
      pinch = null;
      const [left] = [...fingers.values()];
      // the finger that stays can move the page on
      if (left && view.z >= least() && view.z <= most()) { speed = { x: 0, y: 0, t: e.timeStamp, from: left }; return; }
      speed = null;
      roll({ x: 0, y: 0 });
      return;
    }
    // a finger that only scrolls takes hold of a picture or a sticky note with a tap
    if (speed?.from && !cancelled) { const item = itemAt(toPage(speed.from.x, speed.from.y)); if (item) { speed = null; choose(item.id); return; } }
    if (speed) { const go = e.timeStamp - speed.t < 60 ? speed : { x: 0, y: 0 }; speed = null; roll(go); }
  }
  // the page keeps rolling after a flick, and springs back from past its edge
  function roll({ x, y }) {
    let last = performance.now();
    const next = (now) => {
      const dt = Math.min(40, now - last);
      last = now;
      const back = Math.min(1, dt / 90), slow = 0.998 ** dt;
      const z = Math.min(most(), Math.max(least(), view.z));
      if (view.z !== z) {
        const at = toPage(middle.x, middle.y);
        view.z = Math.abs(view.z - z) < 0.002 ? z : view.z + (z - view.z) * back;
        view.x = at.x * view.z - middle.x; view.y = at.y * view.z - middle.y;
      }
      const max = limits();
      const spring = (v, end) => { const to = inRange(v, end); return Math.abs(v - to) < 0.5 ? to : v + (to - v) * back; };
      if (view.x !== inRange(view.x, max.x)) { x *= 0.8; view.x = spring(view.x, max.x); }
      if (view.y !== inRange(view.y, max.y)) { y *= 0.8; view.y = spring(view.y, max.y); }
      view.x += max.x ? x * dt : 0; view.y += y * dt;
      x *= slow; y *= slow;
      drawMoving(); drawLive(); showSheet();
      const resting = view.z === z && view.x === inRange(view.x, max.x) && view.y === inRange(view.y, max.y);
      glide = Math.abs(x) + Math.abs(y) > 0.02 || !resting ? requestAnimationFrame(next) : 0;
    };
    glide = requestAnimationFrame(next);
  }
  // the tip shows before it touches: a pencil held over the page, or a mouse
  function hover(e) {
    const at = spot(e);
    const tool = kit.tool;
    if (tool === "lasso" || (tool === "eraser" && !kit.eraser.precise)) { tip.hidden = true; return; }
    const w = tool === "eraser" ? kit.eraser.width : inkOf(tool).w * view.z;
    tip.hidden = false;
    tip.className = `ink-tip ${tool}`;
    tip.style.cssText = `width:${tool === "highlighter" ? w * 0.36 : Math.max(3, w)}px;height:${Math.max(3, w)}px;transform:translate(${at.x}px,${at.y}px) translate(-50%,-50%);${tool === "eraser" ? `border-color:${I.isDark(paper) ? "#fff" : "#000"}` : `background:${I.shownColor(kit[tool].color, paper)}`}`;
  }
  function wheel(e) {
    e.preventDefault();
    stopGlide();
    const max = () => limits();
    if (e.ctrlKey) {
      corner = stage.getBoundingClientRect();
      const s = spot(e), at = toPage(s.x, s.y);
      view.z = Math.min(most(), Math.max(least(), view.z * Math.exp(-e.deltaY / 200)));
      view.x = at.x * view.z - s.x; view.y = at.y * view.z - s.y;
    } else { view.x += e.deltaX; view.y += e.deltaY; }
    view.x = Math.min(max().x, Math.max(0, view.x)); view.y = Math.min(max().y, Math.max(0, view.y));
    paintMoving();
  }
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", moved);
  stage.addEventListener("pointerup", (e) => up(e));
  stage.addEventListener("pointercancel", (e) => up(e, true));
  stage.addEventListener("pointerleave", () => (tip.hidden = true));
  stage.addEventListener("wheel", wheel, { passive: false });
  // no text selection, magnifier or page swipe from the writing hand
  for (const name of ["touchstart", "touchmove"]) stage.addEventListener(name, (e) => e.preventDefault(), { passive: false });
  stage.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- the tools ----------
  const bar = $(".ink-tools"), options = $(".ink-options"), panelBox = $(".ink-panel");
  const swatches = () => {
    const chosen = I.writes(kit.tool) ? kit[kit.tool].color : -1;
    const all = [...I.COLORS.keys(), ...kit.own].map((i) => `<button type="button" class="ink-swatch" data-color="${i}" aria-label="${I.colorName(i)}" aria-pressed="${chosen === i}"><i style="background:${I.shownColor(i, paper)}"></i></button>`).join("");
    return `<div class="ink-swatches" role="group" aria-label="Colour">${all}</div><label class="ink-mix" style="--now:${I.shownColor(Math.max(0, chosen), paper)}"><input type="color" value="${I.shownColor(Math.max(0, chosen), paper)}" aria-label="Your own colour"></label>`;
  };
  const starButton = () => `<button type="button" class="ink-star" data-star aria-label="Favourite" aria-pressed="${kit.favourites.some((f) => I.samePen(f, I.inHand(kit)))}">${ICON.star}</button>`;
  // the pens that were marked with a star, always in sight
  const favs = $(".ink-favs");
  function drawFavourites() {
    favs.hidden = !kit.favourites.length;
    favs.innerHTML = kit.favourites.map((f, i) => `<button type="button" class="ink-fav" data-fav="${i}" aria-label="${I.colorName(f.color)} ${(I.TIP_NAMES[f.tip] || NAMES[f.tool]).toLowerCase()}, ${Math.round(f.width)} pt" aria-pressed="${I.samePen(f, I.inHand(kit))}">${ICON[f.tool]}<i><b style="height:${Math.min(9, Math.max(2, f.width / (f.tool === "highlighter" ? 5 : 1.6)))}px;background:${I.shownColor(f.color, paper)};opacity:${Math.max(0.35, f.opacity)}"></b></i></button>`).join("");
    const star = options.querySelector(".ink-star");
    if (star) star.outerHTML = starButton();
  }
  const sizeButton = () => {
    const [min, max] = I.WIDTHS[kit.tool], { width, opacity = 1 } = kit[kit.tool];
    const dot = 5 + 17 * ((width - min) / (max - min));
    return `<button type="button" class="ink-size" data-ink="style" aria-label="${I.writes(kit.tool) ? "Thickness and opacity" : "Size"}" aria-expanded="${panel === "style"}"><i><b style="width:${dot}px;height:${dot}px;opacity:${Math.max(0.35, opacity)}"></b></i></button>`;
  };
  function refresh() {
    bar.querySelector('[data-ink="undo"]').disabled = !past.length;
    bar.querySelector('[data-ink="redo"]').disabled = !future.length;
    $(".ink-clear").disabled = !strokes.length && !image && !items.some((i) => i.kind !== "page");
    showChosen();
  }
  // what can be done with the writing that's circled, always in sight; before that, how to start
  const choice_ = (what, key) => `<button type="button" class="ink-choice ${what === "Delete" ? "danger" : ""}" data-${key}="${what}">${what}</button>`;
  const lassoOptions = () => (chosenItem()
    ? `${chosenItem().kind === "sticky" ? `${stickyColours(chosenItem().shade)}${choice_("Type", "item")}` : ""}${choice_("Duplicate", "item")}${choice_("Delete", "item")}`
    : selection && recolouring
    ? `<button type="button" class="ink-choice short back" data-back aria-label="Back">${ICON.back}</button>${swatches()}`
    : selection
    ? CHOICES.map((what) => choice_(what, "chosen")).join("")
    : `<p>Circle your writing, then drag it.</p>${clip ? '<button type="button" class="ink-choice short" data-chosen="Paste">Paste</button>' : ""}`);
  function showChosen() {
    if (kit.tool !== "lasso") return;
    const next = lassoOptions();
    if (next !== options.lasso) { options.innerHTML = next; options.lasso = next; }
  }
  function drawBar(keepScroll = true) {
    options.lasso = null;
    const button = (key, name) => `<button type="button" data-ink="${key}" aria-label="${name}" ${key === "paper" || key === "add" ? `aria-expanded="${panel === key}"` : ""}>${ICON[key]}</button>`;
    bar.innerHTML = `${button("undo", "Undo")}${button("redo", "Redo")}<s></s>${I.TOOLS.map((tool) => `<button type="button" class="ink-tool" data-tool="${tool}" aria-label="${NAMES[tool]}" aria-pressed="${kit.tool === tool}">${ICON[tool]}<i style="background:${I.writes(tool) ? I.shownColor(kit[tool].color, paper) : "none"}" ${I.writes(tool) ? "" : "hidden"}></i></button>`).join("")}<s></s>${button("paper", "Paper")}${button("add", "Add to the page")}`;
    const x = keepScroll ? options.querySelector(".ink-swatches")?.scrollLeft : null;
    if (I.writes(kit.tool)) options.innerHTML = `${swatches()}${starButton()}${sizeButton()}`;
    else if (kit.tool === "eraser") options.innerHTML = `<button type="button" class="ink-choice" data-precise="1" aria-pressed="${kit.eraser.precise}">Precise</button><button type="button" class="ink-choice" data-precise="" aria-pressed="${!kit.eraser.precise}">Whole stroke</button>${kit.eraser.precise ? sizeButton() : ""}`;
    else options.innerHTML = lassoOptions();
    const row = options.querySelector(".ink-swatches"), on = row?.querySelector('[aria-pressed="true"]');
    if (row) row.scrollLeft = x ?? (on ? on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2 : 0);
    drawFavourites();
    refresh();
  }

  // a squiggle in the tool's colour, thickness and opacity, on the note's paper
  function sample() {
    const canvas = panelBox.querySelector("canvas");
    if (!canvas) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * 2; canvas.height = h * 2;
    const c = canvas.getContext("2d");
    c.scale(2, 2);
    c.fillStyle = I.pageColor(paper);
    c.fillRect(0, 0, w, h);
    const ink = I.isDark(paper) ? "#fff" : "#000";
    if (kit.tool === "eraser") { c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); c.arc(w / 2, h / 2, kit.eraser.width / 2, 0, Math.PI * 2); c.stroke(); return; }
    const flat = kit.tool === "highlighter";
    if (flat) { c.fillStyle = ink; c.font = "600 22px ui-rounded, -apple-system, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Key idea", w / 2, h / 2); }
    const points = Array.from({ length: 25 }, (_, i) => ({ x: 34 + ((w - 68) * i) / 24, y: h / 2 - (flat ? 0 : Math.sin((i / 24) * Math.PI * 2) * 11), f: 1 }));
    I.drawStroke(c, { ...inkOf(kit.tool), points }, paper);
  }
  const slider = (key, name, min, max, value, shows) => `<label class="ink-slide"><span>${name}<em>${shows}</em></span><input type="range" data-slide="${key}" min="${min}" max="${max}" step="any" value="${value}" aria-label="${name}" aria-valuetext="${shows}" style="--at:${((value - min) / (max - min)) * 100}%"></label>`;
  function drawPanel() {
    panelBox.hidden = !panel;
    if (!panel) { panelBox.innerHTML = ""; return; }
    const tool = kit.tool;
    if (panel === "style") {
      const [min, max] = I.WIDTHS[tool], { width, opacity } = kit[tool];
      const tips = I.TIPS[tool] ? `<div class="ink-tips" role="group" aria-label="Kind of pen">${I.TIPS[tool].map((t) => `<button type="button" class="ink-choice" data-tip="${t}" aria-pressed="${(kit[tool].tip || "") === t}">${I.TIP_NAMES[t] || NAMES[tool]}</button>`).join("")}</div>` : "";
      panelBox.innerHTML = `<canvas class="ink-sample" aria-hidden="true"></canvas>${tips}${slider("width", I.writes(tool) ? "Thickness" : "Size", min, max, width, `${Math.round(width)} pt`)}${I.writes(tool) ? slider("opacity", "Opacity", 0.1, 1, opacity, `${Math.round(opacity * 100)}%`) : ""}`;
      sample();
      return;
    }
    if (panel === "add") {
      const tile = (key, label, on = null) => `<button type="button" class="ink-tile" data-add="${key}" ${on !== null ? `aria-pressed="${on}"` : ""}>${ICON[key]}<span>${label}</span></button>`;
      panelBox.innerHTML = `<div class="ink-tiles">${tile("photo", "Photo")}${navigator.maxTouchPoints > 0 && navigator.mediaDevices ? tile("camera", "Camera") : ""}${tile("file", "File")}${tile("sticky", "Sticky note")}${tile("ruler", "Ruler", !!ruler)}${tile("calculator", "Calculator", !!calculator)}</div>`;
      return;
    }
    if (panel === "pages") {
      const last = sheet + 1 >= sheets, x = panelBox.querySelector(".ink-sheets")?.scrollLeft;
      panelBox.innerHTML = `<div class="ink-sheets" role="group" aria-label="Pages">${Array.from({ length: sheets }, (_, n) => `<button type="button" data-sheet="${n}" aria-label="Page ${n + 1}" aria-pressed="${n === sheet}"><i></i><span>${n + 1}</span></button>`).join("")}</div>
        <div class="ink-sheet-act"><button type="button" class="ink-choice" data-pages="add" ${last ? "disabled" : ""}>${ICON.add}Add a page</button><button type="button" class="ink-choice danger" data-pages="delete" ${last ? "disabled" : ""}>${ICON.trash}Delete page</button></div>`;
      const row = panelBox.querySelector(".ink-sheets"), on = row.querySelector('[aria-pressed="true"]');
      row.scrollLeft = x ?? on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2;
      row.querySelectorAll("i").forEach((spot_, n) => spot_.append(I.sheetThumb(current(), picture, n, 168)));
      bringSmall();
      return;
    }
    const choice = (kind, value) => `<button type="button" class="ink-paper" data-paper="${kind}" data-value="${value}" aria-pressed="${paper[kind] === value}"><canvas></canvas><span>${capital(value)}</span></button>`;
    const share = (key, name, [min, max]) => slider(key, name, min, max, paper[key] ?? 1, `${Math.round((paper[key] ?? 1) * 100)}%`);
    panelBox.innerHTML = `<h2>Paper</h2><div class="ink-papers">${I.SHADES.map((x) => choice("shade", x)).join("")}</div>
      <h2>Lines</h2><div class="ink-papers four">${I.RULINGS.map((x) => choice("ruling", x)).join("")}</div>
      ${paper.ruling === "blank" ? "" : `<div class="ink-shares">${share("size", "Spacing", I.SIZES)}${share("strength", "Strength", I.STRENGTHS)}</div>`}
      <label class="ink-finger tog"><span><b>Separate pages</b><small>Off: one long page that grows.</small></span><input type="checkbox" role="switch" data-sheets ${paper.sheets ? "checked" : ""}><i></i></label>
      <label class="ink-finger tog"><span><b>Draw with finger</b><small>Off: Apple Pencil writes, a finger scrolls.</small></span><input type="checkbox" role="switch" data-finger ${fingerDraws ? "checked" : ""}><i></i></label>`;
    samples();
  }
  function samples() {
    panelBox.querySelectorAll(".ink-paper").forEach((b) => {
      const canvas = b.querySelector("canvas"), w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = w * 2; canvas.height = h * 2;
      const c = canvas.getContext("2d");
      c.scale(2, 2);
      I.samplePaper(c, { ...paper, [b.dataset.paper]: b.dataset.value }, w, h);
    });
  }
  function openPanel(next) {
    const fresh = next && next !== panel;
    panel = next;
    drawPanel();
    panelBox.classList.toggle("in", !!fresh);
    options.querySelector(".ink-size")?.setAttribute("aria-expanded", panel === "style");
    for (const key of ["paper", "add"]) bar.querySelector(`[data-ink="${key}"]`).setAttribute("aria-expanded", panel === key);
  }

  $(".ink-dock").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { ink, tool, color, precise, paper: kind, value, chosen: what, star, back, fav, item, shade, tip: kind_, add: thing, sheet: n, pages } = b.dataset;
    if (ink === "undo") return undo();
    if (ink === "redo") return redo();
    haptic();
    if (what) return act(what);
    if (item) { const it = chosenItem(); if (item === "Type") typeOn(it); else if (item === "Duplicate") twin(it); else removeItem(it); return; }
    if (shade !== undefined) { edit(chosen, { shade: Number(shade) }); return showChosen(); }
    if (thing) {
      openPanel(null);
      if (thing === "sticky") typeOn(addSticky()); else if (thing === "ruler") toggleRuler(); else if (thing === "calculator") toggleCalculator();
      else page.body.querySelectorAll("[data-pick]")[["photo", "camera", "file"].indexOf(thing)].click();
      return;
    }
    if (n !== undefined) return turnTo(Number(n));
    if (pages) {
      const at = sheet;
      changeSheets(pages === "add" ? I.insertSheet : I.removeSheet, pages === "add" ? at + 1 : at);
      drawPanel();
      if (pages === "add") turnTo(at + 1);
      return;
    }
    if (kind_ !== undefined) { const { tip: was, ...style } = kit[kit.tool]; kit[kit.tool] = kind_ ? { ...style, tip: kind_ } : style; I.saveKit(kit); drawFavourites(); return drawPanel(); }
    if (back !== undefined) { recolouring = false; return drawBar(false); }
    if (star !== undefined) { I.toggleFavourite(kit); I.saveKit(kit); return drawFavourites(); }
    if (fav !== undefined) {
      const { tool: pen, ...style } = kit.favourites[fav];
      kit.tool = pen; kit[pen] = style; panel = null; selection = null; recolouring = false; chosen = null;
      I.saveKit(kit);
      drawBar(false); drawPanel(); paint();
      return;
    }
    if (color !== undefined && kit.tool === "lasso") return recolour(Number(color));
    if (ink) return openPanel(panel === ink ? null : ink);
    if (tool) {
      selection = null; recolouring = false; chosen = null;
      if (kit.tool === tool) return openPanel(panel === "style" || tool === "lasso" ? null : "style");
      kit.tool = tool;
      if (panel) panel = tool === "lasso" || (tool === "eraser" && !kit.eraser.precise) ? null : "style";
      drawBar(false); drawPanel(); paint();
    } else if (color !== undefined) { kit[kit.tool].color = Number(color); drawBar(); if (panel === "style") sample(); }
    else if (precise !== undefined) { kit.eraser.precise = !!precise; if (!precise) panel = null; drawBar(); drawPanel(); }
    else if (kind) {
      paper = { ...paper, [kind]: value };
      // separate pages keep their width, so what's on them stays where it is
      if (kind === "ruling") { if (!paper.sheets) delete paper.width; settle(); }
      I.savePaper(paper);
      drawBar(); drawPanel(); paint(true);
      if (image) showImage();
    }
    I.saveKit(kit);
  });
  const recolour = (color) => selection && exchange((s) => ({ ...s, c: color }));
  // the colour picker says every colour the finger goes over: the one it's closed with is kept
  options.addEventListener("input", (e) => {
    if (e.target.type !== "color" || kit.tool === "lasso") return;
    kit[kit.tool].color = I.mixedColor(e.target.value, paper);
    e.target.parentElement.style.setProperty("--now", e.target.value);
    bar.querySelector(`[data-tool="${kit.tool}"] i`).style.background = e.target.value;
    if (panel === "style") sample();
  });
  options.addEventListener("change", (e) => {
    if (e.target.type !== "color") return;
    const color = I.mixedColor(e.target.value, paper);
    I.keepColor(kit, color);
    if (kit.tool === "lasso") recolour(color); else kit[kit.tool].color = color;
    I.saveKit(kit);
    drawBar(false);
  });
  panelBox.addEventListener("input", (e) => {
    const { slide } = e.target.dataset;
    if (e.target.dataset.finger !== undefined) { fingerDraws = e.target.checked; D.store.set("session.fingerDraws", fingerDraws); haptic(); return; }
    if (e.target.dataset.sheets !== undefined) {
      haptic();
      paper = { ...paper, sheets: e.target.checked };
      if (!paper.sheets && !I.hasColumns(paper)) delete paper.width;
      I.savePaper(paper);
      settle(); paint(true);
      return;
    }
    if (!slide) return;
    const value = Number(e.target.value);
    const ofPaper = slide === "size" || slide === "strength";
    if (ofPaper) paper = { ...paper, [slide]: value }; else kit[kit.tool][slide] = value;
    const shows = slide === "width" ? `${Math.round(value)} pt` : `${Math.round(value * 100)}%`;
    e.target.style.setProperty("--at", `${((value - e.target.min) / (e.target.max - e.target.min)) * 100}%`);
    e.target.setAttribute("aria-valuetext", shows);
    e.target.closest("label").querySelector("em").textContent = shows;
    if (ofPaper) { I.savePaper(paper); samples(); paint(true); return; }
    options.querySelector(".ink-size").outerHTML = sizeButton();
    drawFavourites();
    sample();
    I.saveKit(kit);
  });

  $("header").addEventListener("click", (e) => {
    const act = e.target.closest("[data-ink]")?.dataset.ink;
    // a clean page; undo brings the writing back
    if (act === "clear") { haptic(20); selection = null; change([], null, I.filePages(items)); settle(); paint(true); }
    if (act === "voice") { haptic(); recorder.start(); }
    if (act === "done") { cleanup(); page.onClose = null; page.close(); sweep(); onDone(current(), typed()); }
  });
  pill.addEventListener("click", () => { haptic(); openPanel(panel === "pages" ? null : "pages"); });
  page.body.querySelectorAll("[data-pick]").forEach((input) => input.addEventListener("change", () => { const [file] = input.files; input.value = ""; if (file) { if (input.dataset.pick) addFile(file); else addPicture(file); } }));
  // pictures that were taken off the page go for good once it's done
  const sweep = () => { const kept = new Set(I.picturesOf(current())); dropPictures([...pictures].filter((id) => !kept.has(id))); };
  const keys = (e) => {
    if (document.activeElement?.tagName === "TEXTAREA") return;
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || document.activeElement === name) return;
    e.preventDefault();
    if (e.shiftKey) redo(); else undo();
  };
  // recording goes on while the page is written on: this says so, and stops it
  const voice = $('[data-pill="voice"]');
  const showVoice = (what) => {
    if (what === "problem" && recorder.problem) glassAlert({ title: "No microphone", message: recorder.problem });
    voice.hidden = !recorder.isRecording;
    $('[data-ink="voice"]').disabled = recorder.isRecording;
    voice.lastChild.textContent = voiceTime(recorder.seconds);
  };
  voice.addEventListener("click", () => { haptic(20); recorder.stop(); });
  const unheard = recorder.listen(showVoice);
  showVoice();
  // something was found here: the page opens at it, and it lights up for a moment
  function light(area) {
    // a whole page of a file opens at its top
    const isPage = area.h * view.z > H * 0.8;
    view.y = Math.min(limits().y, Math.max(0, isPage ? area.y * view.z : (area.y + area.h / 2) * view.z - H * 0.4));
    view.x = Math.min(limits().x, Math.max(0, (area.x + area.w / 2) * view.z - W / 2));
    if (isPage) return;
    const glow = document.createElement("i");
    glow.className = "ink-glow";
    glow.style.cssText = `left:${area.x * view.z - view.x - 8}px;top:${area.y * view.z - view.y - 6}px;width:${area.w * view.z + 16}px;height:${area.h * view.z + 12}px`;
    stage.append(glow);
    setTimeout(() => glow.remove(), 2700);
  }
  // kept when the app goes to the background too
  const isChanged = () => past.length > 0 || typed() !== title.trim();
  const pause = () => { if (document.hidden && isChanged()) onPause(current(), typed()); };
  const sizes = new ResizeObserver(fit);
  sizes.observe(stage);
  document.addEventListener("keydown", keys);
  document.addEventListener("visibilitychange", pause);
  cleanup = () => {
    sizes.disconnect(); unheard(); stopGlide(); clearTimeout(rest); clearTimeout(sharp); clearTimeout(still);
    document.removeEventListener("keydown", keys);
    document.removeEventListener("visibilitychange", pause);
    I.filePages(items).forEach((i) => forgetPage(i.picture));
  };
  // closed some other way: nothing that was written is lost
  page.onClose = () => { cleanup(); if (isChanged()) onPause(current(), typed()); };

  drawBar(false);
  fit();
  if (image) showImage();
  if (showing) { light(showing); paint(true); }
  const others = items.filter((i) => i.picture && i.kind !== "page").map((i) => i.picture);
  if (others.length) loadPictures(others).then(() => paint(true));
  return page;
}
