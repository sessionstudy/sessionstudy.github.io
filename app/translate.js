// Translate: a word from the note, or writing that was circled. The app uses
// the system's own sheet. Here the word lists in Session answer first, then
// the browser's own translator where it has one. Nothing is sent anywhere.
import * as D from "./data.js";
import * as E from "./engine.js";
import { COURSES, courseWords } from "./courses.js";
import { esc, haptic, hearButton, openPage } from "./ui.js";

export const TRANSLATE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 5.6h9.6M8 3.4v2.2M10.9 5.6c-.7 3.5-3.3 6.2-6.9 7.6M5.4 8.4c1 2 2.9 3.6 5.3 4.6M12.2 20.6l4.2-10.2 4.2 10.2M13.6 17.3h5.6"/></svg>';
const NAMES = { hu: "Hungarian", en: "English", es: "Spanish", de: "German", fr: "French" };
const ARTICLE = /^(el|los|las|la|un|una|der|die|das|ein|eine|le|les|l|une|the|to|a|an|egy|az) (?=.)/;
const key = (text) => E.normalized(text).replace(ARTICLE, "");

/** What Session's own word lists say, both ways: [{ said, means, from, to }]. */
export function lookUp(text) {
  const wanted = key(text), exact = E.normalized(text);
  if (!wanted) return [];
  const found = [], seen = new Set();
  const look = (term, meaning, from, to) => {
    for (const [said, means, a, b] of [[term, meaning, from, to], [meaning, term, to, from]]) {
      // "ahogy, mint": each of them counts
      if (!said.split(/[,;/]/).some((part) => key(part) === wanted)) continue;
      const id = `${E.normalized(said)}|${E.normalized(means)}`;
      if (!seen.has(id)) { seen.add(id); found.push({ said, means, from: a, to: b, exact: E.normalized(said) === exact }); }
    }
  };
  for (const { language, term, meaning } of D.ownWords.all()) look(term, meaning, language, E.dominantLanguage(meaning) === "hu" ? "hu" : "en");
  for (const course of COURSES) for (const { term, meaning } of courseWords(course)) look(term, meaning, course.id, course.meaningLanguage);
  return found.sort((a, b) => b.exact - a.exact).slice(0, 8);
}

const own = () => (navigator.language || "en").slice(0, 2);
async function languageOf(text) {
  try { const [best] = await (await LanguageDetector.create()).detect(text); if (best?.confidence > 0.4) return best.detectedLanguage.slice(0, 2); } catch { /* not in this browser */ }
  return E.dominantLanguage(text) === "hu" ? "hu" : "en";
}

export function openTranslation(text) {
  const words = text.trim();
  if (!words) return;
  const found = words.length < 60 ? lookUp(words) : [], hasOwn = "Translator" in self;
  const page = openPage({
    title: "Translate", className: "rounded tr-page", back: null, sheet: true, detents: true, a11y: false,
    action: { label: "Done", run: (p) => p.close() },
    render(body) {
      body.innerHTML = `<div class="ap-wrap tr">
        <p class="tr-word ${words.length > 60 ? "long" : ""}">${esc(words)}</p>
        ${found.length ? `<div class="tr-list">${found.map((f) => `<div class="acard tr-row"><p><b>${esc(f.means)}</b><small>${esc(f.said)} · ${NAMES[f.from]} to ${NAMES[f.to]}</small></p>${hearButton(f.means, f.to)}</div>`).join("")}</div>` : ""}
        ${hasOwn ? `<div class="tr-to" role="group" aria-label="Translate to">${Object.entries(NAMES).map(([id, name]) => `<button type="button" data-to="${id}" aria-pressed="false">${name}</button>`).join("")}</div><div class="acard tr-own" hidden></div>`
          : `<p class="muted tr-hint">${found.length ? "For more, press" : "This one isn’t in Session’s word lists. Press"} and hold the words above, then choose Translate.</p>`}</div>`;
    },
  });
  if (!hasOwn) return;
  const box = page.body.querySelector(".tr-own");
  let from = null, turn = 0;
  const say = (html) => { box.hidden = !html; box.innerHTML = html; };
  async function to(language) {
    const mine = ++turn;
    page.body.querySelectorAll("[data-to]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.to === language)));
    say('<i class="cs-spin" aria-hidden="true"></i>');
    try {
      from ||= await languageOf(words);
      const pair = { sourceLanguage: from, targetLanguage: language };
      if (from === language) throw new Error("same");
      if ((await Translator.availability(pair)) === "unavailable") throw new Error("none");
      const machine = await Translator.create({ ...pair, monitor: (m) => m.addEventListener("downloadprogress", (e) => { if (mine === turn && e.loaded < 1) say(`<i class="cs-spin" aria-hidden="true"></i><span>Getting ready… ${Math.round(e.loaded * 100)}%</span>`); }) });
      const said = await machine.translate(words);
      if (mine === turn) say(`<p>${esc(said)}</p>${hearButton(said, language)}`);
    } catch (error) { if (mine === turn) say(`<span>${error.message === "same" ? `This is ${NAMES[language]} already.` : "This browser can’t translate between these two."}</span>`); }
  }
  page.body.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { haptic(); to(b.dataset.to); } });
  // with an answer from the word lists there's nothing to wait for
  if (!found.length) languageOf(words).then((language) => { from = language; const mine = own(); to(NAMES[mine] && mine !== language ? mine : language === "en" ? "hu" : "en"); });
}
