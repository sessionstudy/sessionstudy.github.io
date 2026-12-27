// "Your own words" on the language path, like OwnWordsView in the app: the
// list from class, from a photo or a document. The words found are checked
// once, then a few of them come every day.
import * as D from "./data.js";
import { normalized } from "./engine.js";
import { courseWords } from "./courses.js";
import { wordsIn, documentLines } from "./wordlist.js";
import { choosePage, readPage, showProblem } from "./pagetext.js";
import { esc, haptic, openPage } from "./ui.js";

export const OWN_ICON = {
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><g style="stroke-width:1.8"><path d="M3.6 6.3h16.8M9 6V4.6c0-.9.6-1.5 1.5-1.5h3c.9 0 1.5.6 1.5 1.5V6M5.5 6.5l.8 12.6a2 2 0 0 0 2 1.9h7.4a2 2 0 0 0 2-1.9l.8-12.6"/><path style="stroke-width:1.5" d="m9.2 9.8.3 7.6M12 9.8v7.6M14.8 9.8l-.3 7.6"/></g></svg>',
  viewfinder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.6V5.8A2.8 2.8 0 0 1 5.8 3h1.8M16.4 3h1.8A2.8 2.8 0 0 1 21 5.8v1.8M21 16.4v1.8a2.8 2.8 0 0 1-2.8 2.8h-1.8M7.6 21H5.8A2.8 2.8 0 0 1 3 18.2v-1.8"/><path style="stroke-width:1.7" d="M9.4 7.2h3l3.2 3.3v4.9a1.4 1.4 0 0 1-1.4 1.4H9.8a1.4 1.4 0 0 1-1.4-1.4V8.2a1 1 0 0 1 1-1Zm2.8.2v2.4a1 1 0 0 0 1 1h2.2"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path class="f" d="M8 9.5h1.6l.8-1.3h3.2l.8 1.3H16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z"/><circle class="cut" cx="12" cy="12.4" r="1.6"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5v.01M4.5 12v.01M4.5 17.5v.01"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V12"/><path d="m10 14 .6-2.6 7.6-7.6 2 2-7.6 7.6z"/></svg>',
  swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 4 8.5 8 12M4.5 8.5H18M16 12l4 3.5-4 3.5M19.5 15.5H6"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M8 12h8"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  plusCircle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M12 7.5v9M7.5 12h9"/></svg>',
};

export function ownWordsCard(p) {
  const count = p.ownWordCount, waiting = p.waitingOwnWords.length;
  const words = count === 1 ? "1 word comes from your own lists." : `${count} words come from your own lists.`;
  const line = count === 0 ? "Words from class count too. Take a photo of your list or open a document, and SESSION finds the words in it."
    : waiting === 0 ? `${words} They come back with the rest.`
    : waiting === count ? `${words} They come first, a few a day.`
    : `${words} ${waiting} still new: they come first, a few a day.`;
  return `<article class="acard lw-own lum">
    <h3>${OWN_ICON.camera}<span>Your own words</span></h3>
    <p class="muted">${line}</p>
    <button class="ow-add" type="button" data-words="add">${OWN_ICON.viewfinder}<span>Add from a photo or document</span></button>
    <p class="ow-problem" role="alert" hidden></p>
    <div class="ow-small">${count ? `<button class="pill-btn" type="button" data-words="own">${OWN_ICON.list}<span>See words</span></button>` : ""}
      <button class="pill-btn" type="button" data-words="write">${OWN_ICON.pencil}<span>Write a list</span></button></div></article>`;
}

// ---------- where the words come from ----------
// the reader knows Hungarian and English letters; these it can take for others
const LOOK = {
  es: "Look for ñ, like in “mañana”: it’s easy to misread on a photo.",
  de: "Look for ä and ß, like in “Mädchen” and “Straße”: they’re easy to misread on a photo.",
  fr: "Look for è, ê and ç, like in “très” and “français”: they’re easy to misread on a photo.",
};
/** Camera, photo or document; `onFound` gets the word pairs, and what to look for when they come from a photo. */
export function importWords(button, course, onFound) {
  const problem = button.closest("article, .ow-review")?.querySelector(".ow-problem");
  const label = button.querySelector("span");
  const usual = label.textContent;
  const say = (text) => showProblem(problem, text);
  const take = (lines, unreadable = "", look = "") => {
    const words = lines ? wordsIn(lines, course) : [];
    if (words.length) { say(""); onFound(words, look); return true; }
    const [sample] = courseWords(course);
    say(unreadable || `No word pairs found there. SESSION looks for a word and its meaning in one row, like “${sample.term} – ${sample.meaning}”.`);
    return false;
  };
  say("");
  const example = courseWords(course).slice(0, 3).map((w) => `${w.term} – ${w.meaning}`);
  const waiting = () => {
    const onStep = (text) => { label.textContent = text || "Finding the words…"; };
    onStep("");
    button.disabled = true;
    return { onStep, onRead: () => { label.textContent = usual; button.disabled = false; }, still: () => button.isConnected };
  };
  const fromPage = (photo) => readPage({
    ...waiting(), columns: true, photo, titles: ["Words from a photo", "Scan your list"], what: "list", placeholder: example.join("\n"), button: "Find the words",
    check: (lines) => (wordsIn(lines, course).length ? "" : `No word pairs found there. Write a word and its meaning in one row, like “${example[0]}”.`),
    onText: (lines) => take(lines, "", LOOK[course.id]),
  });
  choosePage({
    title: "Where are your words?", fileLabel: "Open a document", accept: ".pdf,.docx,.txt,.md,.csv,.tsv,.rtf,image/*", onPhoto: fromPage,
    onFile: async (file) => {
      const { onRead } = waiting();
      let lines = null;
      try { lines = await documentLines(file); } catch { /* not a file it knows */ }
      onRead();
      // a scanned PDF is a picture: there's no text in it to read
      take(lines, lines?.some((l) => l.trim()) ? "" : "There’s no text to read in that file. If it’s a scan, take a photo of it instead.");
    },
  });
}

// ---------- the words found, to check once ----------
export function openWordReview(course, words, look = "") {
  let rows = words.map((w) => ({ ...w }));
  const progress = D.progressFor(course);
  const taken = new Set([...progress.ownWords.map((w) => normalized(w.term)), ...progress.cards.map((c) => normalized(c.answer))]);
  const isReady = (r) => r.term.trim() && r.meaning.trim();
  // what will really be added: filled in, and not there already
  const fresh = () => {
    const seen = new Set(taken);
    return rows.filter((r) => { const t = normalized(r.term); if (!isReady(r) || seen.has(t)) return false; seen.add(t); return true; });
  };

  const page = openPage({
    title: `${course.name} words`, back: "Cancel", sheet: true, stays: true, className: "rounded ow-page",
    render(body) {
      body.innerHTML = `<div class="ap-wrap ow-review">
        <div class="ap-head"><h2 class="big-title" tabindex="-1"></h2><p class="muted lead">Check them once: tap a word to fix it, or take it off the list.${look ? ` ${look}` : ""}</p></div>
        <div class="ow-small"><button class="pill-btn" type="button" data-ow="swap">${OWN_ICON.swap}<span>Swap sides</span></button>
          <button class="pill-btn" type="button" data-ow="more">${OWN_ICON.viewfinder}<span>Add another page</span></button></div>
        <p class="ow-problem" role="alert" hidden></p>
        <ul class="ow-rows">${rows.map((r, i) => `<li data-row="${i}" class="${taken.has(normalized(r.term)) ? "taken" : ""}"><div>
            <input class="ow-term" data-side="term" value="${esc(r.term)}" placeholder="${esc(course.name)} word" aria-label="${esc(course.name)} word" lang="${course.id}" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false">
            <input class="ow-meaning" data-side="meaning" value="${esc(r.meaning)}" placeholder="What it means" aria-label="What it means" lang="${course.meaningLanguage}" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false">
            <small>You have this word already</small></div>
          <button class="ow-minus" type="button" data-ow="remove" aria-label="Take “${esc(r.term)}” off the list">${OWN_ICON.minus}</button></li>`).join("")}</ul>
        <button class="ow-new" type="button" data-ow="new">${OWN_ICON.plusCircle}<span>Add a word</span></button>
        <div class="wp-bottom ow-bottom"><button class="btn primary wide" type="button" data-ow="add">${OWN_ICON.plus}<span></span></button>
          <p class="muted small center">A few of them come every day, before the words on the path.</p></div></div>`;
      count(body);
    },
  });
  function count(body) {
    const n = fresh().length;
    body.querySelector(".big-title").textContent = rows.length === 1 ? "1 word found" : `${rows.length} words found`;
    const add = body.querySelector("[data-ow=add]");
    add.disabled = n === 0;
    add.querySelector("span").textContent = n === 1 ? "Add 1 word" : `Add ${n} words`;
  }
  page.body.addEventListener("input", (e) => {
    const li = e.target.closest("[data-row]");
    if (!li) return;
    const row = rows[Number(li.dataset.row)];
    row[e.target.dataset.side] = e.target.value;
    li.classList.toggle("taken", taken.has(normalized(row.term)));
    count(page.body);
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ow]");
    if (!b) return;
    const action = b.dataset.ow;
    if (action === "swap") { haptic(); rows = rows.map((r) => ({ term: r.meaning, meaning: r.term })); page.rerender(); }
    if (action === "remove") { haptic(); rows.splice(Number(b.closest("[data-row]").dataset.row), 1); page.rerender(); }
    if (action === "new") { rows.push({ term: "", meaning: "" }); page.rerender(); [...page.body.querySelectorAll(".ow-term")].pop()?.focus(); }
    if (action === "more") {
      importWords(b, course, (more, note) => {
        look = note || look;
        const seen = new Set(rows.map((r) => normalized(r.term)));
        rows.push(...more.filter((w) => { const t = normalized(w.term); if (seen.has(t)) return false; seen.add(t); return true; }).map((w) => ({ ...w })));
        page.rerender();
      });
    }
    if (action === "add") {
      D.ownWords.add(fresh(), course.id);
      haptic(20);
      page.close();
    }
  });
  return page;
}
