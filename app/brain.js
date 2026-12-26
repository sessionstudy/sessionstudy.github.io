// How the Coach answers a question (CoachBrain in the app, step by step the
// same): it finds what kind of question it is, reads every open file and the
// library, picks the sentence that answers it best and what belongs with it,
// and adds what it knows by itself. When it can't answer, it says so.
import { LEANS, SMALL, SMALL_HUNGARIAN, words, flat as flatOf, has as hasWords, stem, same, isTypo, isHungarian, folded } from "./coachtext.js";
import { concepts, conceptIn, conceptsIn, differenceBetween, isKnown, otherNames } from "./facts.js";
import { formulaFor, unitFor } from "./maths.js";
import { isRequest } from "./request.js";
import { termsIn } from "./cardmaker.js";
import { adviceFor, conceptAt, isExampleLine } from "./study.js";
import { unwrapped } from "./office.js";

const set = (text) => new Set(text.split(" "));
const NAMED = /^(?:Newton|Ohm|Pythagoras|French|First World|Second World|Industrial|Cold War|Solar System)/;
const overlaps = (a, b) => { for (const x of a) if (b.has(x)) return true; return false; };
const upperStart = (t) => t.slice(0, 1).toUpperCase() + t.slice(1);
/** "Kinetic energy" in the middle of a sentence; "DNA" stays as it is */
const lowerStart = (t) => (/^.\p{Ll}/u.test(t) && !NAMED.test(t) ? t.slice(0, 1).toLowerCase() + t.slice(1) : t);

// ---------- the answer ----------
/** `earlier`: [{text, me}], `sources`: [{id, name, subject, text, isOpen}]. null when nothing says anything about it. */
export function answer(question, earlier, sources, isHalf = false) {
  const ask = asking(question, earlier);
  const library = libraryOf(sources);
  // "Is gravity a force?" names two ideas: the one that covers the question
  const known = conceptsIn(ask.about).find((c) => isCovered(ask, c.concept, c.stems))?.concept || null;

  if (ask.kind === "difference") { const text = difference(ask, library); if (text) return text; }
  const halves = isHalf ? null : inHalves(question, earlier, sources);
  if (halves?.isWhole) return halves.text;
  // "How do I study for a test?" is about studying, not about a line with "test" in it
  const tip = adviceFor(ask.about);
  if (tip) return fromMemory(ask, tip, true);
  if (!ask.terms.length) return null;
  if (ask.kind === "list") { const text = list(ask, library); if (text) return text; }

  const found = library.search(ask);
  const [best] = found;
  if (best && best.coverage > 0.55) return fromNotes(ask, found, library, known);
  if (known) return fromMemory(ask, known);
  if (ask.kind === "formula") { const formula = formulaFor(ask.about); if (formula) return `${formula}\n\n${NOT_FROM_NOTES}`; }
  if (isHalf) return null;
  if (halves) return halves.text;
  // something close is better than nothing, as long as it says so
  if (best && best.coverage >= 0.3 && !ask.terms.some((t) => t.isName && !library.matches(t, ask.hungarian).size)) {
    const passage = library.passages[best.passage];
    return `Your notes don’t say exactly that. This is the closest line:\n\n“${library.bold(best, ask).text}”\n\nFrom *${library.files[passage.file].name}*. Ask me about a word in it and I’ll go on from there.`;
  }
  return null;
}

const TWO_QUESTIONS = /^(.{6,}?),?\s+(?:and|és|es|meg)\s+((?:why|how|what|when|where|who|miért|miert|hogyan|mikor|mire|mik|mi|hol|ki|mennyi|hány|hany|melyik|milyen)\s.+)$/iu;

/** "What is friction and why does it matter?": each question gets its own answer, and what the notes leave out is said. */
function inHalves(question, earlier, sources) {
  const [, first, second] = question.trim().replace(/[?!.\s]+$/, "").match(TWO_QUESTIONS) || [];
  if (!second) return null;
  const one = answer(first, earlier, sources, true), two = answer(second, [...earlier, { text: first, me: true }], sources, true);
  if (!one && !two) return null;
  const parts = (text) => text.split("\n\n");
  if (one && two && parts(one)[0].replaceAll("*", "") !== parts(two)[0].replaceAll("*", "")) {
    // where it's from and what to do next are said once, at the end
    const start = parts(one), end = parts(two).at(-1);
    if (start.length > 1 && start.at(-1) === end) start.pop();
    return { isWhole: true, text: `${start.join("\n\n").replace(` ${CHECK}`, "")}\n\n${two}` };
  }
  return { isWhole: false, text: `${one || two}\n\nAs for “${one ? second : first}”: your notes don’t say, and I’d only be guessing.` };
}

/** What the notes can be asked about, as they write it. */
export const topicsOf = (sources, count) => libraryOf(sources).topics(count);

/** What to say when there's no answer: what was missing, and what works. */
export function honest(question, earlier, sources, openQuestions) {
  const ask = asking(question, earlier);
  if (!ask.terms.length) return "I’m not sure which part you mean. Write the word or the question you’re stuck on, and I’ll look for it in your notes.";
  const missing = `**${wordsAsked(ask)}**`;
  const good = libraryOf(sources).topics(3).map((w) => `**${w}**`);
  // said once already: no need for the whole list again
  if (ask.said.includes("What works:")) return `I can’t find ${missing} in your notes either. ${good.length ? `Ask me about ${joined(good, "or")}, or open` : "Open"} the page it’s in with **+**.`;
  const start = sources.length ? `Your notes don’t say anything about ${missing}, and I don’t know enough about it to answer without guessing.` : `I don’t know enough about ${missing} to answer without guessing, and you have no notes here yet.`;
  const tips = ["Open the notes, file or photo it’s in with **+**, and I’ll answer from there."];
  if (good.length) tips.push(`Ask about something your notes do cover, like ${joined(good, "or")}.`);
  tips.push(openQuestions);
  return `${start}\n\nWhat works:\n${tips.map((t) => `- ${t}`).join("\n")}`;
}
/** The part of the question that says what it's about, in its own words: "dog in Spanish" */
function wordsAsked(ask) {
  const own = ask.terms.filter((t) => t.end !== undefined);
  // the question itself reads best: "who painted the Mona Lisa", "how volcanoes form", "how to say dog in Spanish"
  const asked = ask.question.trim().replace(/[?!.\s]+$/, "");
  if (own.length === ask.terms.length && words(asked).length <= 9) {
    if (/^who (?!is |are |was |were )[a-z]+ /i.test(asked)) return `who${asked.slice(3)}`;
    const [, how, rest] = asked.match(/^(how|why) do (.+)$/i) || [];
    if (rest) return /^how$/i.test(how) && /^(?:you|i|we) /i.test(rest) ? `how to ${rest.replace(/^\S+ /, "")}` : `${how.toLowerCase()} ${rest}`;
  }
  if (own.length > 1 && own.length === ask.terms.length) {
    const whole = ask.question.slice(Math.min(...own.map((t) => t.start)), Math.max(...own.map((t) => t.end)));
    if (words(whole).length <= 6) return whole;
  }
  return ask.terms.slice(0, 4).map((t) => t.surface).join(" ");
}

/** A sentence that opens an idea of its own: "Friction is…", "Newton's third law says…", "Inertia: …" */
function startsIdea(p) {
  if (p.label > 0) return true;
  if (LEANS.has(p.words[0].plain) || isExampleLine(p.text)) return false;
  return p.words.slice(1, 7).some((w) => DEFINING.has(w.plain)) || conceptAt(p.text) !== null;
}
const DEFINING = set("is are means says states equals called refers describes");

/** An example from the open files that wasn't shown yet, and the idea it belongs to. */
export function exampleFrom(sources, said) {
  const { passages, files } = libraryOf(sources);
  const isExample = (i) => isExampleLine(passages[i].text);
  const all = [];
  let rule = -1;
  passages.forEach((passage, i) => {
    if (!files[passage.file].isOpen) return;
    if (rule >= 0 && passages[rule].file !== passage.file) rule = -1;
    if (startsIdea(passage)) rule = i;
    else if (rule >= 0 && !LEANS.has(passage.words[0].plain) && ((passages[rule].label > 0 && i === rule + 1) || isExample(i))) all.push({ example: i, idea: rule });
  });
  // the ones that call themselves an example come first
  const found = [...all.filter((f) => isExample(f.example)), ...all.filter((f) => !isExample(f.example))];
  const best = found.find((f) => !said.includes(passages[f.example].text)) || found[0];
  return best ? { example: passages[best.example].text, idea: passages[best.idea].text, name: files[passages[best.example].file].name } : null;
}

// ---------- what is being asked ----------
const DIFFERENCE = "difference differences different differ differs compare compared versus vs distinguish kulonbseg kulonbsege kulonbozik hasonlitsd".split(" ");
const EXAMPLE = "example examples instance pelda peldat peldak peldakat peldaul".split(" ");
const SIMPLER = ["simpler", "simply", "simplify", "easier", "shorter", "briefly", "in short", "simple words", "simple terms", "simple way", "simple version", "eli5", "don get", "dont get", "don understand", "dont understand", "didn get", "didn understand", "confused", "confusing", "nem ertem", "nem vilagos", "m five", "m 5", "egyszerubben", "egyszeruen", "egyszeru szavakkal", "roviden", "rovidebben", "konnyebben"];
const MORE = ["tell me more", "more about", "go on", "continue", "anything else", "what else", "more detail", "more details", "tovabb", "folytasd", "meselj meg", "tobbet"];
const LIST = ["list", "types of", "kinds of", "name the", "name all", "causes of", "stages of", "steps of", "parts of", "effects of", "sorold", "fajtai", "tipusai", "okai", "lepesei"];
const WHICH = ["what are the", "which are the", "mik a", "melyek a", "mi a", "mondd el a"];
const HOW_MANY = { two: 2, three: 3, four: 4, five: 5, six: 6, ket: 2, harom: 3, negy: 4, ot: 5, hat: 6 };
const countOf = (flat) => { for (const w of flat.trim().split(" ")) { const n = HOW_MANY[w] || (/^[2-9]$/.test(w) ? Number(w) : 0); if (n) return n; } return null; };
const COUNTS = "two three four five six 2 3 4 5 6 ket harom negy ot hat".split(" ");

export function kindOf(flat) {
  const has = (list) => hasWords(list, flat);
  const starts = (list) => list.some((w) => flat.startsWith(` ${w} `));
  if (has(DIFFERENCE)) return "difference";
  if (has(EXAMPLE)) return "example";
  if (has(SIMPLER) || !flat.trim()) return "simpler";     // "???"
  if (has(MORE) || flat === " more ") return "more";
  if (has(LIST) || (has(WHICH) && has(COUNTS))) return "list";
  if (has(["why", "how come", "reason", "reasons", "what causes", "what caused", "miert", "mi okozza", "mi okozta", "mitol"])) return "why";
  if (has(["formula", "formulas", "equation", "equations", "calculate", "keplet", "keplete", "kepletet"])) return "formula";
  if (has(["unit", "units", "measured in", "measured", "mertekegyseg", "mertekegysege", "mertekegyseget", "merjuk", "merik"])) return "units";
  if (starts(["when", "mikor"]) || has(["when did", "when was", "when were", "what year", "which year", "what date", "melyik evben"])) return "when";
  if (starts(["who", "whose", "ki", "kik", "kinek"]) || has(["who was", "who is", "who were", "who did", "ki volt", "kik voltak"])) return "who";
  if (starts(["where", "hol", "hova", "honnan"])) return "place";
  if (has(["how many", "how much", "how long", "how far", "how fast", "how big", "how high", "how old", "hany", "mennyi", "milyen messze", "milyen gyors"])) return "howMany";
  if (has(["what is", "what are", "whats", "what was", "what does", "define", "definition", "meaning", "mi az", "mi a", "mit jelent", "mit jelentenek", "mik azok"])) return "definition";
  if (has(["how", "hogyan", "mukodik"])) return "how";
  return "general";
}

// these say what kind of answer is wanted, not what about
const ASKS_FOR = {
  formula: set("formula formulas keplet keplete kepletet calculate equation equations"),
  units: set("unit units mertekegyseg mertekegysege mertekegyseget merjuk merik measured measure"),
  simpler: set("simpler simply simplify easier shorter simple eli5"),
  why: set("reason reasons cause causes caused okozza okozta"),
  list: set("causes stages steps sorold fajtai tipusai okai lepesei harom ket negy 2 3 4 5 6"),
  example: set("simple good real life everyday jo"),
  more: set("anything else"),
  when: set("year date evben"),
  howMany: set("long far fast big high old messze gyors"),
};
const LISTED = set("types kinds causes stages steps parts reasons effects rules laws fajtai tipusai okai lepesei reszei");
// where it was learnt, not what
const BACKGROUND = new Set("physics chemistry biology history maths math geography class teacher chapter homework exam test book school fizika kemia tortenelem matek ora tanar dolgozat".split(" ").map(stem));

/** The words a question is about. */
export function contentOf(question, kind) {
  const hungarian = isHungarian(question);
  const terms = [];
  words(question).forEach((word, place) => {
    const isNumber = /^\p{N}+$/u.test(word.plain);
    // the "ban" of "1918-ban" is only an ending
    if (/[\p{N}][-–]$/u.test(question.slice(0, word.start)) && !isNumber) return;
    if ((word.plain.length < 2 && !isNumber) || SMALL.has(word.plain) || (hungarian && SMALL_HUNGARIAN.has(word.plain))
      || ASKS_FOR[kind]?.has(word.plain) || terms.some((t) => t.stem === word.stem)) return;
    const surface = question.slice(word.start, word.end);
    terms.push({ stem: word.stem, surface, weight: isNumber ? 0.6 : 1, isName: place > 0 && /^\p{Lu}/u.test(surface), start: word.start, end: word.end });
  });
  const own = terms.filter((t) => !BACKGROUND.has(t.stem));
  return own.length ? own : terms;
}

const POINTING = "it its they them their that this these those ez ezt ennek azt annak ezek azok belole ebbol abbol errol arrol rola".split(" ");
const GOING_ON = [" what about ", " how about ", " and ", " es a ", " es az ", " mi a helyzet "];
/** Does the message name something, or does it only go on from the last one ("simpler", "why?")? */
export function hasOwnContent(text, besides = []) {
  const known = new Set([...besides].map(stem));
  return contentOf(text, kindOf(flatOf(text))).some((t) => !known.has(t.stem)) || (!known.size && Boolean(conceptIn(text)));
}
/** "And friction?", "How is it measured?": only clear with the question before it */
export function goesOn(text) {
  const flat = flatOf(text);
  return !hasOwnContent(text) || GOING_ON.some((s) => flat.startsWith(s)) || (hasWords(POINTING, flat) && contentOf(text, kindOf(flat)).length <= 2);
}

/** "WW1" and "World War 1" are the First World War. */
const spelled = (t) => t.replace(/\b(?:ww ?2|wwii|world war (?:2|two|ii))\b/gi, "Second World War").replace(/\b(?:ww ?1|wwi|world war (?:1|one|i))\b/gi, "First World War");
function asking(asked, earlier) {
  const question = spelled(asked);
  const flat = flatOf(question);
  let kind = kindOf(flat);
  let terms = contentOf(question, kind);
  let about = question;

  // "Why?", "How is it measured?", "And friction?": the question before says what it's about
  const before = earlier.filter((t) => t.me).map((t) => spelled(t.text)).filter((t) => contentOf(t, kindOf(flatOf(t))).length && !isRequest(t)).pop();
  if (before !== undefined) {
    const was = kindOf(flatOf(before));
    const carried = contentOf(before, was);
    if (!terms.length && !conceptIn(question)) {
      terms = carried.map((t) => ({ ...t, end: undefined }));
      about = before;
    } else if (terms.length <= 2 && hasWords(POINTING, flat)) {
      const own = new Set(terms.map((t) => t.stem));
      terms = [...terms, ...carried.filter((t) => !own.has(t.stem)).map((t) => ({ ...t, weight: t.weight * 0.6, end: undefined }))];
      about = `${question} ${before}`;
    }
    if ((kind === "general" || kind === "definition") && GOING_ON.some((s) => flat.startsWith(s)) && was !== "difference" && was !== "more") kind = was;
  }
  // "What is work?": the word itself is too common to look for on its own
  if (!terms.length) {
    const known = conceptIn(question);
    if (known) terms = words(known.concept.title).map((w) => ({ stem: w.stem, surface: w.plain, weight: 1, isName: false }));
  }
  return {
    question, kind, terms, about,
    hungarian: isHungarian(question),
    // what the Coach has said already
    said: earlier.filter((t) => !t.me).map((t) => t.text).join("\n").replaceAll("**", ""),
    // "causes", "types": what a list is of
    count: countOf(flat),
    listWords: new Set(words(question).filter((w) => LISTED.has(w.plain)).map((w) => w.stem)),
  };
}

/** Is the question really about this idea? "The current situation in Russia" isn't about electric current. */
function isCovered(ask, concept, stems) {
  const own = [...new Set(words([concept.title, concept.definition, concept.simple, concept.example, concept.extra, ...concept.names].join(" ")).map((w) => w.stem))];
  const isOpen = (t) => !stems.some((s) => same(s, t.stem, ask.hungarian)) && !own.some((s) => same(s, t.stem));
  const open = ask.terms.filter(isOpen);
  // "Is gravity a force?": both are ideas it knows, which is close enough
  const close = open.filter((t) => isKnown(t.stem)).length * 0.5;
  return !open.some((t) => t.isName) && ask.terms.length - open.length + close >= ask.terms.length * 0.6;
}

// ---------- everything there is to read ----------
// the same files are asked about again and again
let kept = null;
function libraryOf(sources) {
  const isSame = (a, b) => a.id === b.id && a.name === b.name && a.text === b.text && a.isOpen === b.isOpen;
  if (kept && kept.sources.length === sources.length && kept.sources.every((s, i) => isSame(s, sources[i]))) return kept.library;
  kept = { sources: sources.map((s) => ({ ...s })), library: new Library(sources) };
  return kept.library;
}

class Library {
  files = [];
  passages = [];
  places = new Map();       // where each word stands
  headings = new Map();

  constructor(sources) {
    let room = 200000;
    for (const source of sources) {
      if (room <= 0) break;
      const text = source.text.slice(0, Math.min(room, 40000));
      room -= text.length;
      const index = this.files.length;
      this.files.push({ id: source.id, name: source.name, stems: new Set(words(`${source.name} ${source.subject}`).map((w) => w.stem)), isOpen: source.isOpen });
      this.passages.push(...passagesOf(text, index));
    }
    const note = (map, key, index) => { if (map.has(key)) map.get(key).push(index); else map.set(key, [index]); };
    this.passages.forEach((passage, index) => {
      for (const s of passage.stems) note(this.places, s, index);
      for (const s of passage.headingStems) note(this.headings, s, index);
    });
    this.vocabulary = [...new Set([...this.places.keys(), ...this.headings.keys()])];
  }

  /** How the notes write a word of the question; a typo only when there's nothing else. */
  matches(term, hungarian) {
    const found = this.vocabulary.filter((s) => same(s, term.stem, hungarian));
    if (found.length) return new Set(found);
    const others = otherNames(term.stem, hungarian);
    const translated = this.vocabulary.filter((s) => others.some((o) => same(s, o, false)));
    return new Set(translated.length ? translated : this.vocabulary.filter((s) => isTypo(term.stem, s)));
  }

  search(ask) {
    const passages = this.passages;
    if (!passages.length) return [];
    const matches = ask.terms.map((term) => {
      const stems = this.matches(term, ask.hungarian);
      const inText = new Set([...stems].flatMap((s) => this.places.get(s) || [])), inHeading = new Set([...stems].flatMap((s) => this.headings.get(s) || []));
      const count = inText.size || inHeading.size;
      return { stems, rarity: Math.log(1 + passages.length / Math.max(1, count)), weight: term.weight, inText, inHeading, isExact: EXACT.has(term.stem) || /^\p{N}+$/u.test(term.stem) };
    });
    const whole = matches.reduce((sum, m) => sum + m.rarity * m.weight, 0);
    if (!(whole > 0)) return [];

    const candidates = new Set(matches.flatMap((m) => [...m.inText, ...m.inHeading]));
    const hits = [];
    for (const index of candidates) {
      const passage = passages[index], file = this.files[passage.file];
      let score = 0, covered = 0, own = 0;
      const found = [];
      for (const m of matches) {
        const worth = m.rarity * m.weight;
        if (m.inText.has(index)) {
          score += worth; covered += worth; own += worth;
          const place = passage.words.findIndex((w) => m.stems.has(w.stem));
          if (place >= 0) found.push(place);
        } else if (m.inHeading.has(index)) { score += worth * 0.6; covered += worth; }
        else if (overlaps(m.stems, file.stems)) { score += worth * 0.35; covered += worth; }
      }
      // "second law" next to each other is that law, not any law
      for (let i = 1; i < found.length; i += 1) if (found[i] === found[i - 1] + 1) score += 1.2;
      score *= fit(passage, ask.kind, found.length ? Math.min(...found) : null);
      if (file.isOpen) score *= 1.15;
      // another war's year, or the first law when the second was meant
      const isOther = matches.some((m) => m.isExact && !m.inText.has(index) && !m.inHeading.has(index) && !overlaps(m.stems, file.stems));
      const share = isOther ? 0.5 : 1;
      hits.push({ passage: index, score: score * share, coverage: (covered / whole) * share, ownCoverage: (own / whole) * share });
    }
    return hits.sort((a, b) => b.score - a.score || a.passage - b.passage);
  }

  /** The words of a passage the question is about: the longest run of them, [from, to). */
  run(passage, ask) {
    const stems = new Set(ask.terms.flatMap((t) => [...this.matches(t, ask.hungarian)]));
    const isAsked = (i) => i < passage.words.length && stems.has(passage.words[i].stem);
    let best = null, start = -1;
    for (let i = 0; i <= passage.words.length; i += 1) {
      if (isAsked(i)) { if (start < 0) start = i; continue; }
      if (start < 0) continue;
      // "Treaty of Versailles" is one name
      if (isAsked(i + 1) && ["of", "and"].includes(passage.words[i].plain)) continue;
      if (!best || i - start > best[1] - best[0]) best = [start, i];
      start = -1;
    }
    return best;
  }

  bold(hit, ask) {
    const passage = this.passages[hit.passage];
    const run = this.run(passage, ask);
    const lead = this.lead(hit.passage);
    const before = lead === null ? "" : `${this.passages[lead].text} `;
    if (!run) return { key: hit.ownCoverage === 0 && passage.heading ? lowerStart(passage.heading) : ask.terms.map((t) => t.surface).join(" "), text: before + passage.text };
    const from = passage.words[run[0]].start, to = passage.words[run[1] - 1].end;
    let key = passage.text.slice(from, to);
    // only the start of the sentence made it a capital
    if (run[0] === 0 && !/\p{Lu}/u.test(key.slice(1))) key = lowerStart(key);
    return { key, text: `${before}${passage.text.slice(0, from)}**${passage.text.slice(from, to)}**${passage.text.slice(to)}` };
  }

  /** The sentence that "This is called…" or "It is measured in…" points back to. */
  lead(index) {
    const own = this.passages[index], above = this.passages[index - 1];
    if (!above || own.label !== 0 || !LEANS.has(own.words[0]?.plain)) return null;
    return above.file === own.file && above.heading === own.heading && above.isItem === own.isItem ? index - 1 : null;
  }

  /** "Bethlen István was the prime minister", and not just his name in a line about something else */
  saysWho(hit, ask) {
    const passage = this.passages[hit.passage], run = this.run(passage, ask);
    if (!run) return true;
    if (passage.label > 0 && run[0] < passage.label) return true;
    const after = passage.text.slice(passage.words[run[1] - 1].end, passage.words[run[1]]?.start);
    const next = passage.words[run[1]]?.plain || "";
    return /^\s*(?:[(,–—-]|:)/.test(after) || (run[0] <= 1 && WAS.has(next)) || passage.words.slice(Math.max(0, run[0] - 4), run[0]).some((w) => WAS.has(w.plain));
  }

  /** Does the sentence start with what was asked, or only mention it? */
  isAbout(hit, ask) {
    const run = this.run(this.passages[hit.passage], ask);
    return run ? run[0] <= 3 : hit.ownCoverage === 0 && this.passages[hit.passage].isFirst && this.passages[hit.passage].headingStems.size <= ask.terms.length + 1;
  }

  /** The lines after a rule, up to the next rule. */
  after(rule) {
    const lines = [], own = this.passages[rule];
    for (const index of [rule + 1, rule + 2]) {
      const next = this.passages[index];
      if (!next || startsIdea(next) || next.file !== own.file || next.heading !== own.heading) break;
      if (!LEANS.has(next.words[0].plain)) lines.push(index);
    }
    return lines;
  }

  /** What belongs with a sentence: the rule it's an example of, the examples after it, and other places that say something about it. */
  related(index, found, limit = 2) {
    const passages = this.passages, own = passages[index], isIdea = startsIdea(own);
    const scores = new Map();
    for (let distance = 1; distance <= 3; distance += 1) {
      const next = passages[index + distance];
      if (!next || next.file !== own.file || next.heading !== own.heading) break;
      if (startsIdea(next) && (isIdea || isExampleLine(own.text) || distance > 1)) break;     // the next idea begins
      scores.set(index + distance, 1.6 - distance * 0.4);
    }
    for (let distance = 1; distance <= 3 && !isIdea; distance += 1) {
      const above = passages[index - distance];
      if (!above || above.file !== own.file || above.heading !== own.heading) break;
      scores.set(index - distance, startsIdea(above) ? 1.7 : 0.9 - distance * 0.3);
      if (startsIdea(above)) break;
    }
    for (const hit of found.slice(1, 7)) {
      if (hit.ownCoverage > 0.55 && hit.passage !== index) scores.set(hit.passage, (scores.get(hit.passage) || 0) + (passages[hit.passage].file === own.file ? 1.1 : 1.4));
    }
    const lead = this.lead(index);
    const fitting = [...scores].filter(([i, score]) => score >= 0.8 && i !== index && i !== lead && !own.flat.includes(passages[i].flat))
      .sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i);
    const lines = [];
    for (const i of fitting) if (lines.length < limit && !lines.some((l) => passages[l].flat.includes(passages[i].flat))) lines.push(i);
    return lines.sort((a, b) => a - b);
  }

  /** A title that a fuller sentence repeats, or the same sentence in a second
      note, says nothing new. */
  withoutCopies(found) {
    const first = found.slice(0, 40), flats = first.map((h) => this.passages[h.passage].flat);
    return first.filter((_, i) => !first.some((h, o) => o !== i && h.coverage > 0.55 && flats[o].includes(flats[i]) && (flats[o] !== flats[i] || o < i)));
  }

  /** What can be asked about, as the notes write it, from the open ones first: terms, headings, ideas it knows, then words that come back often. */
  topics(count) {
    const isOpen = this.files.some((f) => f.isOpen);
    const own = this.passages.filter((p) => !isOpen || this.files[p.file].isOpen).slice(0, 200);
    const found = [];
    const add = (name) => {
      const flat = flatOf(name);
      if (flat.trim() && !found.some((f) => flatOf(f).includes(flat) || flat.includes(flatOf(f)))) found.push(name.trim());
    };
    for (const p of own) if (p.label > 0 && p.label <= 4) add(p.text.slice(p.words[0].start, p.words[p.label - 1].end));
    for (const p of own) if (p.isFirst && p.heading && p.heading !== own[0].heading && p.headingStems.size <= 5) add(p.heading);
    for (const p of own) { const known = conceptAt(p.text); if (known) add(lowerStart(known.title)); }
    if (found.length < count) {
      const seen = new Map();
      own.forEach((p) => p.words.forEach((w) => {
        if (w.plain.length < 5 || SMALL.has(w.plain) || SMALL_HUNGARIAN.has(w.plain) || /\p{N}/u.test(w.plain)) return;
        if (!seen.has(w.stem)) seen.set(w.stem, { word: p.text.slice(w.start, w.end), count: 0, first: seen.size });
        seen.get(w.stem).count += 1;
      }));
      for (const { word } of [...seen.values()].sort((x, y) => y.count - x.count || x.first - y.first)) if (found.length < count) add(word);
    }
    return found.slice(0, count);
  }
}

// ---------- reading a page ----------
const BULLETS = new Set([..."-•*–·▪◦‣→✓"]);
const ABBREVIATIONS = set("e.g i.e etc mr mrs ms dr st vs approx fig no pl kb stb ill ún");
// letters of formulas: "F = ma" is about force, mass and acceleration
const SYMBOLS = { F: "force", m: "mass", a: "acceleration", v: "speed", s: "distance", d: "distance", t: "time", E: "energy", W: "work", P: "power", V: "voltage", I: "current",
  R: "resistance", p: "momentum", Q: "charge", g: "gravity", h: "height", ρ: "density" };

function passagesOf(text, file) {
  const result = [];
  let heading = "", headingStems = new Set(), isFirst = true;
  const lines = unwrapped(text).split(/\r\n|\r|\n/);
  // on a page of terms "Term – meaning" is a label too, so its neighbours aren't taken for its details
  const isTerms = termsIn(lines).length > 0;
  for (const raw of lines) {
    let line = raw.replaceAll("**", "").trim();
    let isItem = false, isMarked = false;
    while (line && (line[0] === "#" || (BULLETS.has(line[0]) && /\s/.test(line[1] || "")))) {
      if (line[0] === "#") isMarked = true; else isItem = true;
      line = line.slice(1).trim();
    }
    const number = /^\d{1,2}[.)]\s+/.exec(line);
    if (number) { line = line.slice(number[0].length); isItem = true; }
    const all = words(line);
    if (!all.length) continue;
    const end = line.at(-1);

    const isTitle = !isItem && all.length <= 6 && !".!?;,".includes(end) && !line.includes("=") && (end === ":" || !line.includes(":"));
    if (isMarked || isTitle || (all.length <= 8 && end === ":")) {
      heading = end === ":" ? line.slice(0, -1) : line;
      headingStems = new Set(all.map((w) => w.stem));
      isFirst = true;
      continue;
    }
    for (const sentence of sentencesOf(line)) {
      const own = words(sentence);
      if (!own.length) continue;
      const stems = new Set(own.map((w) => w.stem));
      if (sentence.includes("=")) {
        for (const w of own) {
          const letters = [...sentence.slice(w.start, w.end)];
          if (letters.length <= 3 && letters.every((l) => SYMBOLS[l])) for (const l of letters) stems.add(stem(SYMBOLS[l]));
        }
      }
      const colon = isTerms ? sentence.search(/:|\s[–—-]\s/) : sentence.indexOf(":");
      const label = colon < 0 ? 0 : own.filter((w) => w.end <= colon).length;
      result.push(passage(file, sentence, own, stems, heading, headingStems, label <= (isTerms ? 8 : 4) && label < own.length ? label : 0, isItem, isFirst));
      isFirst = false;
    }
  }
  // a page of headings only: they are what it says
  if (!result.length) {
    for (const line of text.split(/\r\n|\r|\n/).map((l) => l.trim())) {
      const own = words(line);
      if (own.length) result.push(passage(file, line, own, new Set(own.map((w) => w.stem)), "", new Set(), 0, true, !result.length));
    }
  }
  return result;
}
const passage = (file, text, own, stems, heading, headingStems, label, isItem, isFirst) => ({ file, text, words: own, stems, heading, headingStems, label, isItem, isFirst, flat: ` ${own.map((w) => w.plain).join(" ")} ` });

function sentencesOf(line) {
  const letters = [...line];
  const found = [];
  let start = 0;
  for (let i = 0; i + 2 < letters.length; i += 1) {
    if (!".!?…".includes(letters[i]) || !/\s/.test(letters[i + 1]) || !/[\p{Lu}\p{N}“"'(]/u.test(letters[i + 2])) continue;
    let from = i;
    while (from > start && !/\s/.test(letters[from - 1])) from -= 1;
    const word = letters.slice(from, i).join("").toLowerCase();
    if (letters[i] === "." && (ABBREVIATIONS.has(word) || /^\p{L}$/u.test(word))) continue;
    found.push(letters.slice(start, i + 1).join(""));
    start = i + 2;
  }
  found.push(letters.slice(start).join(""));
  return found.map((s) => s.trim()).filter(Boolean);
}

// ---------- which sentence fits the question ----------
// a question with one of these means that one and no other
const EXACT = set("first second third fourth fifth");
const MEASURES = ["measured", "unit", "units", "mertekegysege", "mertekegyseg", "merjuk"];
const CAUSES = ["because", "so", "since", "due to", "therefore", "causes", "caused", "caused by", "as a result", "leads to", "led to", "mert", "ezert", "miatt", "hiszen"];
const EXAMPLES = ["for example", "example", "for instance", "e g", "such as", "peldaul", "pelda", "pl"];
const MONTHS = "january february march april june july august september october november december januar februar marcius aprilis majus junius julius augusztus szeptember oktober november december".split(" ");

const WAS = set("is was were are became volt lett vagyis azaz born invented discovered wrote led founded ruled");
const MONTH = `(?:${MONTHS.join("|")})`;
const YEAR = "\\d{3,4}";
const DATES = [
  new RegExp(`${YEAR}\\.?\\s+${MONTH}\\p{L}*(?:\\s+\\d{1,2}(?:\\s?[–-]\\s?\\d{1,2})?)?`, "giu"),
  new RegExp(`\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH},?\\s+${YEAR}`, "giu"),
  new RegExp(`${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+${YEAR}`, "giu"),
  new RegExp(`${MONTH}\\s+${YEAR}`, "giu"),
  new RegExp(`(?<![\\p{L}\\p{N}.,])(?:1\\d{3}|20\\d{2})(?:\\s?[–-]\\s?(?:1\\d{3}|20\\d{2}))?(?![\\p{N}])`, "gu"),
];
/** The one date in a sentence; null when there's none, or when it could be another one */
export function dateIn(text) {
  const plain = [...text].map((c) => folded(c).slice(0, 1) || c).join("");
  for (const pattern of DATES) {
    const found = [...plain.matchAll(pattern)];
    if (found.length > 1) return null;
    if (found.length) return [...text].slice([...plain.slice(0, found[0].index)].length).slice(0, [...found[0][0]].length).join("");
  }
  return null;
}

function fit(p, kind, firstWord) {
  const has = (list) => hasWords(list, p.flat);
  // only its heading has the word: the first line under it says the most
  if (firstWord === null && p.isFirst) return 1.5;
  switch (kind) {
    case "definition": case "general": case "simpler": case "more":
      if (firstWord === null) return 1;
      // "Inertia is…", "Inertia: …"
      return (has(["is", "are", "means", "called", "equals", "refers to", "az", "jelenti", "nevezzuk"]) || p.label > 0 || p.text.includes("=") ? 1.25 : 1) * (firstWord <= 3 ? 1.15 : 1);
    case "why": return has(CAUSES) ? 1.35 : 1;
    case "example": return has(EXAMPLES) ? 1.4 : 1;
    case "formula": return p.text.includes("=") ? 1.7 : has(["equals", "times", "divided by"]) ? 1.4 : 1;
    case "units": return has(MEASURES) ? 1.7 : 1;
    case "when": return p.words.some((w) => /^\p{N}{4}$/u.test(w.plain)) || has(MONTHS) ? 1.6 : p.words.some((w) => /^\p{N}/u.test(w.plain)) ? 1.2 : 1;
    case "howMany": return p.words.some((w) => /^\p{N}/u.test(w.plain)) || has("one two three four five six seven eight nine ten".split(" ")) ? 1.4 : 1;
    case "who": return p.words.slice(1).some((w) => /\p{Lu}/u.test(p.text[w.start])) ? 1.3 : 1;
    case "place": return has(["in", "at", "near", "between", "from"]) ? 1.15 : 1;
    case "how": return has(["by", "when", "then", "first", "through", "using", "ha", "amikor"]) || has(CAUSES) ? 1.2 : 1;
    case "list": return p.text.includes(",") && has(["and", "or", "es", "vagy"]) ? 1.4 : 1;
    default: return 1;
  }
}

// ---------- writing the answer ----------
const NOT_FROM_NOTES = "This is from what I know, not from your notes.";
const CHECK = "Want to check you’ve got it? Tap **Quiz me**.";
const joined = (names, word = "and") => (names.length < 2 ? names[0] || "" : `${names.slice(0, -1).join(", ")} ${word} ${names.at(-1)}`);
const from = (passages, library) => `From ${joined([...new Set(passages.map((i) => library.files[library.passages[i].file].name))].map((n) => `*${n}*`))}.`;

function fromNotes(ask, hits, library, known) {
  const found = library.withoutCopies(hits);
  const isSaid = (i) => ask.said.includes(library.passages[i].text);
  const quote = (i) => `• ${library.passages[i].text}`;
  const good = found.filter((h) => h.coverage > 0.55);
  const [best] = good;
  const { key: asked, text } = library.bold(best, ask);
  // "ma" of "F = ma" says less than the law it stands for
  const key = asked.length < 4 && known ? lowerStart(known.title) : asked;

  if (ask.kind === "more") {
    const lines = [];
    for (const i of [...good.map((h) => h.passage), ...library.related(best.passage, found, 4)]) if (!isSaid(i) && !lines.includes(i) && lines.length < 4) lines.push(i);
    if (!lines.length) return `That’s everything your notes say about **${key}**.${known ? `\n\nOne thing worth knowing: ${known.extra}` : ""}\n\n${CHECK}`;
    return `There’s more about **${key}** in your notes:\n\n${[...lines].sort((a, b) => a - b).map(quote).join("\n")}\n\n${from(lines, library)} ${CHECK}`;
  }
  if (ask.kind === "example") {
    // one that says so, or what stands right after the rule
    let example = good.find((h) => hasWords(EXAMPLES, library.passages[h.passage].flat) && !isSaid(h.passage))?.passage;
    for (const h of good.slice(0, 3)) example ??= library.after(h.passage).find((i) => !isSaid(i));
    if (example !== undefined) {
      const shows = good.find((h) => h.passage < example);
      const rule = shows ? `\n\nIt shows this idea: “${library.bold(shows, ask).text}”` : "";
      return `Here’s an example of **${key}** from your notes:\n\n“${library.passages[example].text}”${rule}${known ? `\n\n**Another one:** ${known.example}` : ""}\n\n${from([example], library)} ${CHECK}`;
    }
    if (known) return `Your notes have no other example of **${key}**, so here’s one from me:\n\n${known.example}\n\nThe idea in your notes: “${text}”\n\n${from([best.passage], library)} ${CHECK}`;
  }
  if (ask.kind === "simpler") {
    if (known) return `**In simple words:** ${known.simple}\n\n**Picture it:** ${known.example}\n\nYour notes put it like this: “${text}”\n\n${from([best.passage], library)} ${CHECK}`;
    const short = good.slice(0, 4).filter((h) => h.score > best.score * 0.6).reduce((a, b) => (library.passages[b.passage].text.length < library.passages[a.passage].text.length ? b : a), best);
    const picture = library.related(short.passage, found, 1)[0];
    return `The short version of **${key}**:\n\n“${library.bold(short, ask).text}”${picture === undefined ? "" : `\n\nPicture it: ${library.passages[picture].text}`}\n\n${from([short.passage], library)} ${CHECK}`;
  }

  // the notes only mention it: what it is comes first
  if (known && ask.kind === "definition" && !library.isAbout(best, ask)) {
    return `${known.definition}\n\n**In simple words:** ${known.simple}\n\nYour notes mention it here:\n\n“${text}”\n\nThe explanation is from me, the line ${lowerStart(from([best.passage], library))} ${CHECK}`;
  }

  // a name in the line isn't yet who it was
  if (ask.kind === "who" && !library.saysWho(best, ask)) {
    const line = `Your notes don’t say who **${upperStart(key)}** was, but they mention the name here:\n\n“${text}”`;
    return known ? `${known.definition}\n\n${line}\n\n${from([best.passage], library)}` : `${line}\n\n${from([best.passage], library)} Open more notes with **+** and I’ll look there too.`;
  }
  if (ask.kind === "when") {
    const day = dateIn(library.passages[best.passage].text);
    if (day) return `**${day}**\n\nYour notes say:\n\n“${text}”\n\n${from([best.passage], library)} ${CHECK}`;
  }

  const reasons = ask.kind === "why" && hasWords(CAUSES, library.passages[best.passage].flat);
  let reply = reasons ? `Here’s the reason your notes give:\n\n“${text}”`
    : ask.kind === "why" && !known ? `Your notes don’t say why, but this is what they say about **${key}**:\n\n“${text}”` : `Here’s what your notes say about **${key}**:\n\n“${text}”`;
  const related = library.related(best.passage, found);
  if (related.length) reply += `\n\nIt goes together with:\n${related.map(quote).join("\n")}`;
  if (ask.kind === "units" && !hasWords(MEASURES, library.passages[best.passage].flat)) { const unit = unitFor(ask.about); if (unit) reply += `\n\n${unit}`; }
  if (known) {
    if (ask.kind === "formula") { const formula = formulaFor(ask.about, 1); if (formula) reply += `\n\n${formula}`; }
    if (ask.kind === "why" || ask.kind === "how") reply += `\n\n**What’s behind it:** ${known.definition}`;
    if (ask.kind === "definition" || ask.kind === "general") reply += `\n\n**In simple words:** ${known.simple}`;
  }
  return `${reply}\n\n${from([best.passage, ...related], library)} ${CHECK}`;
}

function fromMemory(ask, known, isAdvice = false) {
  const isSaid = ask.said.includes(known.definition);
  if (!isAdvice && isSaid && [known.extra, known.example, known.simple].every((t) => ask.said.includes(t)) && ask.kind !== "formula") {
    return `That’s all I know about **${lowerStart(known.title)}** by myself. Open some notes about it with **+**, and we’ll go on from there.`;
  }
  const worth = `**Worth knowing:** ${known.extra}`;
  let body;
  if (ask.kind === "example") body = `Here’s an example of **${lowerStart(known.title)}**:\n\n${known.example}\n\n**The idea behind it:** ${known.definition}`;
  else if (ask.kind === "simpler") body = `**In simple words:** ${known.simple}\n\n**Picture it:** ${known.example}`;
  else if (ask.kind === "more") body = isSaid ? worth : `${known.definition}\n\n${worth}`;
  else if (ask.kind === "formula") { const formula = formulaFor(ask.about); body = `${known.definition}${formula ? `\n\n${formula}` : ""}\n\n**For example:** ${known.example}`; }
  else if (ask.kind === "units") { const unit = unitFor(ask.about); body = `${unit ? `${unit}\n\n` : ""}${known.definition}`; }
  else if (isSaid) body = worth;
  else if (ask.kind === "why" || ask.kind === "how") body = `${known.definition}\n\n**For example:** ${known.example}\n\n${worth}`;
  else body = `${known.definition}\n\n**In simple words:** ${known.simple}\n\n**For example:** ${known.example}`;
  return isAdvice ? body : `${body}\n\n${NOT_FROM_NOTES}`;
}

const COUNT_NAMES = { 2: "two", 3: "three", 4: "four", 5: "five", 6: "six" };
/** "What are the three laws?": the items under a heading, or the lines that begin with it. */
function list(ask, library) {
  const passages = library.passages;
  const stems = ask.terms.map((t) => library.matches(t, ask.hungarian));
  if (!stems.length) return null;
  const isAbout = (own) => stems.every((s) => overlaps(s, own));
  // "Causes" in a file called "The First World War" are the causes of the war
  const isAsked = (p) => {
    if (isAbout(p.headingStems)) return true;
    if (!overlaps(ask.listWords, p.headingStems)) return false;
    const file = [...library.files[p.file].stems];
    return ask.terms.every((t, i) => overlaps(stems[i], p.headingStems) || file.some((s) => same(s, t.stem, ask.hungarian)));
  };

  // "the three laws": three lines that each start with one
  if (ask.count && ask.listWords.size) {
    const named = passages.map((_, i) => i).filter((i) => passages[i].words.slice(0, 5).some((w) => ask.listWords.has(w.stem)) && startsIdea(passages[i]));
    const own = named.filter((i) => passages[i].file === passages[named[0]].file);
    if (own.length === ask.count) {
      return `Your notes have all ${COUNT_NAMES[ask.count] || ask.count}:\n\n${own.map((i, n) => `${n + 1}. ${passages[i].text}`).join("\n")}\n\n${from(own, library)} Cover them and say them out loud, then tap **Quiz me**.`;
    }
  }

  const labelled = passages.map((_, i) => i).filter((i) => passages[i].label > 0 && isAbout(new Set(passages[i].words.slice(0, passages[i].label).map((w) => w.stem))));
  let items = [];
  if (labelled.length >= 2) items = labelled.filter((i) => passages[i].file === passages[labelled[0]].file);
  else {
    // the heading that says "Causes" when causes are asked for, or one with points under it
    let best = 0;
    passages.forEach((start, first) => {
      if (!start.isFirst || !isAsked(start)) return;
      const own = passages.map((_, i) => i).filter((i) => i >= first && passages[i].file === start.file && passages[i].heading === start.heading);
      const worth = (overlaps(ask.listWords, start.headingStems) ? 2 : 0) + (own.some((i) => passages[i].isItem) ? 1 : 0);
      if (worth > best) { best = worth; items = own; }
    });
  }
  if (items.length < 2) return null;
  const { heading } = passages[items[0]];
  const hasHeading = isAsked(passages[items[0]]) && items.every((i) => passages[i].heading === heading);
  const name = hasHeading ? lowerStart(heading) : ask.terms.map((t) => t.surface).join(" ");
  const shown = items.slice(0, 8);
  return `Here’s what your notes list about **${name}**:\n\n${shown.map((i, n) => `${n + 1}. ${passages[i].text}`).join("\n")}\n\n${from(shown, library)} Cover them and say them out loud, then tap **Quiz me**.`;
}

// ---------- two things side by side ----------
const SIDES = [
  /(?:^|\s)between\s+(.+?)\s+and\s+(.+)$/i, /^(?:compare|distinguish)\s+(.+?)\s+(?:and|with|to|from)\s+(.+)$/i,
  /^(?:how (?:is|are)|what makes)\s+(.+?)\s+(?:different|differ)\s+(?:from|to|than)\s+(.+)$/i, /^how (?:does|do)\s+(.+?)\s+differ\s+from\s+(.+)$/i,
  /^(?:what'?s?\s+is\s+|what’s\s+)?(.+?)\s+(?:vs\.?|versus)\s+(.+)$/i, /(?:^|\s)különbség\s+(.+?)\s+(?:és|es)\s+(.+?)(?:\s+között|\s+kozott)?$/i,
  /^hasonlítsd össze\s+(.+?)\s+(?:és|es|meg|with)\s+(.+)$/i,
];
/** "the difference between A and B", "A vs B", "compare A with B" */
function sidesOf(question) {
  const text = question.replace(/^[ ?!.]+|[ ?!.]+$/g, "");
  const side = (t) => t.replace(/^(?:the|an|a|az)\s+/i, "").trim();
  for (const pattern of SIDES) { const m = pattern.exec(text); if (m) return [side(m[1]), side(m[2])]; }
  return null;
}

function difference(ask, library) {
  const sides = sidesOf(ask.about);
  if (!sides || !sides[0] || !sides[1]) return null;
  // "kinetic and potential energy": both are energies
  const second = words(sides[1]);
  if (words(sides[0]).length === 1 && second.length === 2) {
    const whole = `${sides[0]} ${sides[1].slice(second[1].start, second[1].end)}`, flat = flatOf(whole);
    if (concepts.some((c) => c.names.includes(flat.trim())) || library.passages.some((p) => p.flat.includes(flat))) sides[0] = whole;
  }
  const used = [];
  let knows = false;
  const say = (side, other) => {
    const own = asking(`What is ${side}?`, []);
    const others = new Set(words(other).map((w) => w.stem));
    const concept = conceptIn(side)?.concept || null;
    // a line about this one, rather than one about both
    const worth = (hit) => (overlaps(library.passages[hit.passage].stems, others) ? hit.score : hit.score * 1.2);
    const fitting = own.terms.length ? library.search(own).filter((h) => h.coverage > 0.7 && library.isAbout(h, own)) : [];
    if (fitting.length) {
      const best = fitting.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      used.push(best.passage);
      return { line: `- **${upperStart(side)}:** “${library.passages[best.passage].text}”`, concept };
    }
    if (!concept) return null;
    knows = true;
    return { line: `- **${upperStart(side)}:** ${concept.definition}`, concept };
  };
  const a = say(sides[0], sides[1]);
  const b = a && say(sides[1], sides[0]);
  if (!a || !b) return null;
  // one sentence that has both says it best
  let reply = used.length === 2 && used[0] === used[1] ? `Your notes say this about both:\n\n“${library.passages[used[0]].text}”`
    : `**${upperStart(sides[0])}** and **${sides[1]}**, side by side:\n\n${a.line}\n${b.line}`;
  const fact = differenceBetween(a.concept, b.concept, sides);
  if (fact) reply += `\n\n**The difference:** ${fact}`;
  if (!used.length) return `${reply}\n\n${NOT_FROM_NOTES}`;
  return `${reply}\n\n${from(used, library)}${knows ? " The other one is from what I know." : ""} ${CHECK}`;
}
