// The text of a page: a scan, a photo or a document. A photo is read here, on
// this device, like in the app. When it's too hard to read, the page opens:
// its text can be put right, or copied from the picture with the phone.
import { esc, openPage, glassDialog } from "./ui.js";
import { readPhoto } from "./ocr.js";

const ICON = {
  paste: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6.5A1.5 1.5 0 0 0 5 6.5v12A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17.5 5H15M9 3.5h6v3H9zM9 11.5h6M9 15h4"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 3 1.8 20.5h20.4z"/><path class="cut" d="M12 9.5v5M12 17.5v.01"/></svg>',
};
/** An orange line under the buttons; an empty text takes it away. */
export function showProblem(el, text) {
  if (!el) return;
  el.innerHTML = text ? `${ICON.warn}<span>${esc(text)}</span>` : "";
  el.hidden = !text;
}

/** Camera, photo or file, like OwnNotesMenu in the app. A picture goes to `onPhoto`, any other file to `onFile`; `more` is a list of `{title, run}`. */
export async function choosePage({ title, fileLabel, accept, onPhoto, onFile, more = [] }) {
  const choice = await glassDialog({ title, buttons: ["Scan with the camera", "Choose a photo", fileLabel, ...more.map((m) => m.title)] });
  more[choice - 3]?.run();
  if (choice === 0) pickFile("image/*", onPhoto, true);
  if (choice === 1) pickFile("image/*", onPhoto);
  if (choice === 2) pickFile(accept, (file) => (file.type.startsWith("image/") ? onPhoto(file) : onFile(file)));
}

/** The system's file picker, for one file. */
export const pickFile = (accept, onPick, camera = false) => pickFiles(accept, ([file]) => { if (file) onPick(file); }, false, camera);
/** For any number of them; an empty list when it's closed without choosing. `camera`: a phone opens it straight away. */
export function pickFiles(accept, onPick, multiple = true, camera = false) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.multiple = multiple;
  if (camera) input.setAttribute("capture", "environment");
  input.hidden = true;
  input.addEventListener("change", () => { const files = [...input.files]; input.remove(); onPick(files); });
  input.addEventListener("cancel", () => { input.remove(); onPick([]); });
  document.body.append(input);
  input.click();
}

// ---------- a photo, read by itself ----------
const SURE = 70;
/** What to show while the reader is on its way, the first time only. */
export const arriving = (part) => (part < 1 ? `Getting ready… ${Math.round(part * 100)}%` : "");
// for places with nothing of their own to show that a photo is being read
export function pill(said = "Reading the photo…") {
  const el = document.createElement("div");
  el.className = "read-pill";
  el.setAttribute("role", "status");
  el.innerHTML = '<i class="cs-spin" aria-hidden="true"></i><span></span>';
  const say = (text) => { const next = text || said; if (el.lastChild.textContent !== next) el.lastChild.textContent = next; };
  say("");
  document.body.append(el);
  return { say, close: () => el.remove() };
}
/** Reads the photo and goes straight on with its text. Only when that isn't enough, or not sure, does the page of `openPageText` open.
 *  `language` is the one being learnt, for word lists; `onStep` gets what to show while the reader arrives, "" once it reads; `still` says if anyone is waiting. */
export async function readPage({ photo, language = "", onStep, onRead = () => {}, still = () => true, ...page }) {
  const own = onStep ? null : pill();
  const tell = onStep || own.say;
  let read = null;
  try { read = await readPhoto(photo, { language, onPart: (part) => tell(arriving(part)) }); } catch { /* no signal the first time, an old browser, a picture it can't open */ }
  own?.close();
  onRead();
  if (!still()) { page.onClosed?.(); return; }
  const lines = read?.lines || [];
  if (lines.length && read.sure >= SURE && !page.check(lines)) { page.onText(lines); page.onClosed?.(); return; }
  openPageText({ photo, found: lines, ...page });
}

/** `check` gives what's wrong with the text, or nothing; then `onText` gets it. `found` is what could be read of the photo. `onClosed` runs however it closes. */
export function openPageText({ photo, found = [], titles, what, placeholder, button, check, onText, onClosed }) {
  const url = photo ? URL.createObjectURL(photo) : "";
  const page = openPage({
    title: titles[photo ? 0 : 1], back: "Cancel", sheet: true, className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap ow-text">
        ${photo ? `<img class="ow-photo" src="${url}" alt="Your photo">` : ""}
        ${photo && !found.length ? '<p class="muted">The words on this photo were too hard to read here. Your iPhone or iPad can often still copy them.</p>' : ""}
        <ol class="ow-steps">${(photo
          ? found.length ? ["This photo was hard to read. Put right what’s wrong below.", "Or take it again: closer, straight from above, in good light."]
          : [`Press and hold a word in the photo, then stretch the selection over the whole ${what}.`, "Tap Copy, then Paste here."]
          : ["Tap the box, then tap it again and choose Scan Text.", `Point the camera at your ${what} and tap Insert.`])
          .map((s, i) => `<li><b>${i + 1}</b><span>${s}</span></li>`).join("")}</ol>
        <div class="ow-small"><button class="pill-btn" type="button" data-pt="paste">${ICON.paste}<span>Paste</span></button></div>
        <textarea class="ow-box" rows="${photo ? 5 : 8}" placeholder="${esc(placeholder)}" aria-label="The text from the page" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
        <p class="ow-problem" role="alert" hidden></p>
        <button class="btn primary wide" type="button" data-pt="use" disabled>${esc(button)}</button></div>`;
    },
  });
  page.onClose = () => { if (url) URL.revokeObjectURL(url); onClosed?.(); };
  const [box, use, problem] = [".ow-box", "[data-pt=use]", ".ow-problem"].map((s) => page.body.querySelector(s));
  box.value = found.join("\n");
  use.disabled = !box.value.trim();
  box.addEventListener("input", () => { use.disabled = !box.value.trim(); showProblem(problem, ""); });
  page.body.addEventListener("click", async (e) => {
    const action = e.target.closest("[data-pt]")?.dataset.pt;
    if (action === "paste") {
      try {
        box.value = [box.value.trim(), (await navigator.clipboard.readText()).trim()].filter(Boolean).join("\n");
        use.disabled = !box.value.trim();
      } catch { box.focus(); showProblem(problem, "Tap the box and choose Paste."); }
    }
    if (action === "use") {
      const lines = box.value.split(/\r?\n/);
      const wrong = check(lines);
      if (wrong) { showProblem(problem, wrong); return; }
      page.close();
      onText(lines);
    }
  });
}
