// Finds what matters in study material and writes it up as an outline
// (CoachOutline in the app): the headings lead, each with its few most important
// points in note form. Nothing is invented: every point is a sentence of the
// page, only shorter.
import { timelineOf, datedPair } from "./timeline.js";
import { words, folded, sameStart, isHungarian, SMALL, SMALL_HUNGARIAN, LEANS } from "./coachtext.js";

const MOST = 60000;
const rx = (source, flags = "iu") => new RegExp(source, flags);

// ---------- the page as headings, paragraphs and bullets ----------
const BULLET = /^\s*(?:[-•*–·▪◦‣→✓]|\d{1,2}\))\s+(?=\S)/u;
const NUMBERED = /^(?:\d{1,2}(?:\.\d{1,2})*\.?|[IVX]{1,5}\.|[A-Z]\))\s+(?=\p{Lu})/u;
const PAGE_NUMBER = /^(?:[-–—\s]*\d{1,4}[-–—\s]*|\d{1,4}\.?\s*oldal|(?:page|oldal)\s*\d{1,4}(?:\s*(?:of|\/)\s*\d{1,4})?)$/iu;
const SPLIT_LINE = /^[^:]{2,60}(?::\s+\S|\s[–—=]\s)/u;
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;
const endsSentence = (text) => /[.!?…]["”’»)]*$/u.test(text);
const startsLow = (text) => /^\p{Ll}/u.test(text);

const headingText = (line) => line.trim().replace(/^#+\s*/, "").replace(/\*\*/g, "").replace(NUMBERED, "").replace(/\s*:$/, "").trim();
function looksLikeHeading(line) {
  const text = line.trim();
  if (/^#+\s*\S/.test(text)) return true;
  if (BULLET.test(line) || text.length > 72 || wordCount(text) > 10 || /[.!?;,…]$/u.test(text) || SPLIT_LINE.test(text.replace(NUMBERED, ""))) return false;
  return /^[\p{Lu}\p{N}]/u.test(text) && (text.match(/\p{L}/gu) || []).length >= 3;
}

/** `[{title, items: [{text, bullet}]}]`; the first title can be null */
function partsOf(text) {
  let lines = String(text).slice(0, MOST).normalize("NFC").replace(/\r\n?/g, "\n").replace(/\u00ad/g, "").split("\n").map((l) => l.replace(/[\t\u00a0 ]+/g, " ").trimEnd());
  // page numbers, and what stands on the top of every page
  const seen = new Map();
  for (const l of lines) { const t = l.trim(); if (t) seen.set(t, (seen.get(t) || 0) + 1); }
  lines = lines.filter((l) => !PAGE_NUMBER.test(l.trim()) || !l.trim()).filter((l) => !(l.trim().length < 80 && seen.get(l.trim()) >= 3));
  // text copied from a PDF breaks its lines at the edge of the page
  const long = lines.map((l) => l.trim().length).filter((n) => n >= 40).sort((a, b) => a - b);
  const edge = long.length >= 5 ? long[Math.floor(long.length * 0.9)] : 0;
  const width = edge > 0 && edge <= 130 && long[Math.floor(long.length / 2)] >= edge * 0.75 ? edge : 0;

  const isHead = new Array(lines.length).fill(false);
  let next = null; // the line after this one that isn't empty
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const text = lines[i].trim();
    if (!text) continue;
    const before = lines[i - 1]?.trim() || "";
    const free = !before || endsSentence(before) || /:$/.test(before) || BULLET.test(lines[i - 1]) || !width || looksLikeHeading(lines[i - 1]);
    const body = next !== null && (isHead[next] || BULLET.test(lines[next]) || lines[next].trim().length >= 60 || (endsSentence(lines[next].trim()) && wordCount(lines[next]) >= 5));
    // a sentence that was cut at the edge of the page goes on in small letters
    const cut = next === i + 1 && startsLow(lines[next].trim()) && !BULLET.test(lines[next]) && (text.length >= 40 || sentencesIn(text).length > 1);
    isHead[i] = free && body && !cut && looksLikeHeading(lines[i]);
    next = i;
  }

  const parts = [{ title: null, items: [] }];
  let open = null;
  let last = "";
  lines.forEach((line, i) => {
    const text = line.trim();
    if (!text) { open = null; return; }
    if (isHead[i]) { parts.push({ title: headingText(line), items: [] }); open = null; return; }
    const bullet = BULLET.test(line);
    const goesOn = open && !bullet && (startsLow(text) || (width && last.length >= width * 0.7));
    if (goesOn) open.text = /\p{L}-$/u.test(open.text) && startsLow(text) ? open.text.slice(0, -1) + text : `${open.text} ${text}`;
    else { open = { text: bullet ? line.replace(BULLET, "").trim() : text, bullet }; parts.at(-1).items.push(open); }
    last = text;
  });
  return parts.filter((p) => p.title !== null || p.items.length);
}

// ---------- sentences ----------
const ABBREVIATED = new Set("pl kb ill dr prof sz un vo ld kr e u i mr mrs ms vs st no fig gr br id ifj cca bp".split(" "));
export function sentencesIn(text) {
  const out = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?…]+["”’»)]*\s+(?=["„“‘«(]?[\p{Lu}\p{N}])/gu)) {
    const word = text.slice(from, m.index).split(/[\s(„"]/).at(-1);
    if (m[0][0] === "." && m[0][1] !== ".") {
      // "II. József", "19. század", "Kr. e.", "pl. A": the sentence goes on
      if (/^(?:[IVXLC]+|\d{1,2}|\p{Lu})$/u.test(word) || ABBREVIATED.has(folded(word).split(".").at(-1))) continue;
      if (/^\d{3,4}$/.test(word) && /^\d/.test(text.slice(m.index + m[0].length))) continue;
    }
    out.push(text.slice(from, m.index + m[0].length).trim());
    from = m.index + m[0].length;
  }
  out.push(text.slice(from).trim());
  return out.filter(Boolean);
}

// ---------- which words the page is about ----------
const ALSO_SMALL = new Set((`valamint illetve pedig azonban tovabba ezert igy majd ekkor soran altal mellett miatt utan elott alatt ellen kulonbozo egyes tobbi mas uj elso masodik harmadik sajat teljes `
  + `nagy kis resze reszet nagyobb kisebb korulbelul szinten szamara hozza hozott letrehozott ahogy amelynek amelyek amelyet melynek melyben amelyben azert mivel viszont azaz vagyis ilyen olyan kozel csokken novekszik alakul fugg tartozik kerult jott allt kapott vett tett hatott valt indult kezdodott `
  + `also many much more most less very however although while during after before between among such then thus therefore because new first second third large small big great own same made make making used use uses using called known became become began early late later often usually like only even`).split(" "));
const isNumber = (plain) => /^\d/.test(plain);

/** "töltéssel", "közelében", "melegít": not how a word stands in a dictionary */
const INFLECTED = /(?:val|vel|ban|ben|nak|nek|ból|ből|ról|ről|tól|től|hoz|hez|höz|ért|ít|[áé]st|s[áé]g[oe]t|(\p{L})\1[ae]l)$/iu;
const inCommon = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n += 1; return n; };
const ENDINGS = new Set("a e i t k ot et at ok ek ak".split(" "));

/** A key for each word: "kormány", "kormányt" and "kormánynak" share theirs, and so do "éghajlata" and "éghajlatot". */
function vocabulary(all, hungarian) {
  const plain = new Map();
  for (const text of all) for (const w of words(text)) {
    if (w.plain.length < 3 || isNumber(w.plain) || SMALL.has(w.plain) || ALSO_SMALL.has(w.plain) || (hungarian && SMALL_HUNGARIAN.has(w.plain))) continue;
    plain.set(w.plain, (plain.get(w.plain) || 0) + 1);
  }
  const byStart = new Map();
  const key = new Map();
  for (const word of [...plain.keys()].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))) {
    const start = word.slice(0, 3);
    const near = byStart.get(start) || [];
    const found = near.find((k) => sameStart(k, word, hungarian) || (hungarian && inCommon(k, word) >= Math.max(5, word.length - 3)));
    key.set(word, found || word);
    if (!found) byStart.set(start, [...near, word]);
  }
  return key;
}
const keysOf = (text, key) => new Set(words(text).map((w) => key.get(w.plain)).filter(Boolean));

// ---------- what makes a sentence matter ----------
const DEFINES = rx("(?<!\\p{L})(?:is called|are called|is known as|refers to|is defined as|means that|nevezzük|nevezik|nevezték|hívjuk|azt jelenti|az a|az az|olyan \\p{L}+,? a[mk]\\p{L}+|fogalma|definíciója|mértékegysége|formája|mértéke)(?!\\p{L})");
const IS_A = /^(?:(?:The|An?)\s)?\p{L}[\p{L}\s’'-]{1,40}?\s(?:is|are|was|were)\s(?:the|an?)\s/u;
const KEY = rx("(?<!\\p{L})(?:most important|main (?:cause|reason|idea|goal|aim)|key|essential|crucial|significant|in short|to sum up|overall|states that|laws?|legfontosabb|legjelentősebb|fontos|lényeg\\p{L}*|legfőbb|fő (?:oka?|célja?|feladat\\p{L}*)|meghatározó|döntő|alapvető|jelentős|összefoglalva|összességében|kimondja|törvény\\p{L}*)(?!\\p{L})");
const CAUSES = rx("(?<!\\p{L})(?:because|therefore|as a result|caused|causes|led to|leads to|so that|consequence|resulted in|ezért|emiatt|mert|következtében|következménye\\p{L}*|eredményeként|eredményeképpen|hatására|okozta|okozza|oka|ennek köszönhetően|így)(?!\\p{L})");
const FACT = /(?<![\p{L}\d])(?:1\d{3}|20\d{2}|\d{3})(?!\d)|\d+\s?%|=/u;
const EXAMPLE = rx("(?<!\\p{L})(?:for example|for instance|e\\.g\\.|such as when|például|pl\\.)");
const TALK = rx("(?:^(?:imagine|picture|let’s|let's|think of|look at|as we|képzelj\\p{L}*|képzeljük|gondolj\\p{L}*|gondoljunk|nézzük|nézd|figyeld|figyeljük|emlékezz\\p{L}*)|(?<!\\p{L})(?:lásd|ábrán|see page|see figure|fig\\.|figure \\d|\\d+\\. ábra|\\d+\\. oldal\\p{L}*))");
const CONNECTED = rx("^(?:ezért|emiatt|így|ennek (?:következtében|köszönhetően|eredményeként)|therefore|as a result|thus|hence|consequently|because of this)(?!\\p{L})");

const SUMS_UP = rx("^(?:overall|in conclusion|to sum up|in short|összességében|összefoglalva)(?!\\p{L})");

const leans = (text) => LEANS.has(words(text)[0]?.plain);
const names = (text) => (text.slice(1).match(/(?<=\s)\p{Lu}\p{L}{2,}/gu) || []).length;

function cue(s) {
  let c = 0;
  if (DEFINES.test(s.text) || IS_A.test(s.text)) c += 0.35;
  if (KEY.test(s.text)) c += 0.3;
  if (CAUSES.test(s.text)) c += 0.2;
  if (FACT.test(s.text)) c += 0.15;
  if (names(s.text)) c += 0.1;
  if (s.opens) c += 0.2;
  if (s.bullet) c += 0.15;
  if (EXAMPLE.test(s.text)) c -= 0.5;
  if (TALK.test(s.text)) c -= 0.8;
  if (/\?["”]?$/u.test(s.text)) c -= 0.6;
  if (/!["”]?$/u.test(s.text)) c -= 0.3;
  if (leans(s.text) || /^egy\s/iu.test(s.text)) c -= 0.15;
  const n = wordCount(s.text);
  if (n < 7 && !s.bullet) c -= n < 5 ? 0.4 : 0.15;
  if (n > 40) c -= 0.15;
  return c;
}

function study(text) {
  const hungarian = isHungarian(text);
  const parts = partsOf(text);
  const sentences = [];
  parts.forEach((part, p) => part.items.forEach((item, i) => sentencesIn(item.text).forEach((t, k) => {
    sentences.push({ text: t, part: p, item: i, bullet: item.bullet, opens: k === 0 && !item.bullet, index: sentences.length });
  })));
  const titled = parts.filter((p) => p.title !== null && p.items.length);
  // a few English lines are their own outline: the rule, then its examples
  if (sentences.filter((s) => wordCount(s.text) >= 4).length < 4 || (titled.length < 2 && sentences.length < 12 && !hungarian)) return null;
  return { parts, titled, ...scored(sentences, parts.map((p) => p.title || "").join("\n"), hungarian) };
}

/** How much each sentence carries of what the page keeps coming back to, and what it says about itself */
function scored(sentences, titles, hungarian) {
  const key = vocabulary([titles, ...sentences.map((s) => s.text)], hungarian);
  const inTitles = keysOf(titles, key);
  const times = new Map();
  for (const s of sentences) {
    s.keys = keysOf(s.text, key);
    for (const k of s.keys) times.set(k, (times.get(k) || 0) + 1);
  }
  const weight = (k) => ((times.get(k) || 0) > 1 ? Math.log(1 + times.get(k)) : 0.25) * (inTitles.has(k) ? 1.5 : 1);
  for (const s of sentences) s.central = s.keys.size ? [...s.keys].reduce((sum, k) => sum + weight(k), 0) / Math.pow(s.keys.size + 2, 0.7) : 0;
  const top = Math.max(...sentences.map((s) => s.central), 0.0001);
  for (const s of sentences) { s.share = s.central / top; s.score = s.share + cue(s); }
  return { hungarian, sentences, key, weight, times };
}

const overlap = (a, b) => {
  let n = 0;
  for (const k of a) if (b.has(k)) n += 1;
  return n / Math.max(1, Math.min(a.size, b.size));
};
/** The best few, without saying the same thing twice, in reading order */
function best(list, count) {
  const chosen = [];
  const left = [...list];
  while (chosen.length < count && left.length) {
    const value = (s) => s.score - 0.45 * Math.max(0, ...chosen.map((c) => overlap(s.keys, c.keys)));
    let at = 0;
    for (let i = 1; i < left.length; i += 1) if (value(left[i]) > value(left[at])) at = i;
    chosen.push(left.splice(at, 1)[0]);
  }
  return chosen.sort((a, b) => a.index - b.index);
}

// ---------- a sentence in note form ----------
const OPENERS = rx("^(?:however|moreover|furthermore|in addition|additionally|also|in fact|indeed|finally|overall|in conclusion|to sum up|in short|of course|"
  + "(?:it is important to (?:note|remember|know)|note|remember|it is (?:well )?known|we can say) that|"
  + "ugyanakkor|emellett|ezenkívül|ezen kívül|továbbá|azonban|ráadásul|valójában|tehát|vagyis|végül|eközben|mindemellett|mindezek mellett|összességében|összefoglalva|természetesen|"
  + "(?:fontos|érdemes) (?:megjegyezni|tudni|kiemelni|megemlíteni),? hogy|(?:tudjuk|köztudott|megállapítható|elmondható|azt mondhatjuk),? hogy)[,:]?\\s+");
const ASIDE = /\s*\((?:[^()]{26,}|(?:lásd|ld\.|see|pl\.|e\.g\.|fig)[^()]*)\)/giu;
const SO = rx("(?:,|;)\\s(?:ezért|emiatt|így|ennek következtében|ezáltal|therefore|thus|so(?! that)|as a result,?)\\s(?=\\S)");
const RELATIVE = rx(",\\s(?:a?mely\\p{L}*|ami\\p{L}*|aki\\p{L}*|ahol|which|who|where|whose)\\s");
const THOUGH = rx(",\\s(?:bár|noha|habár|although|though|whereas)\\s");
const capital = (t) => t.slice(0, 1).toUpperCase() + t.slice(1);

function shorter(sentence, asNote = true) {
  let t = sentence.replace(ASIDE, "").replace(OPENERS, "").trim();
  if (asNote && CONNECTED.test(t)) t = t.replace(rx(`${CONNECTED.source},?\\s+`), "");
  for (const clause of [THOUGH, RELATIVE]) {
    const m = t.length > 110 && t.match(clause);
    if (!m || m.index < 40) continue;
    const rest = t.slice(m.index + 2);
    const comma = rest.indexOf(", ");
    // ", which was invented by Hargreaves in 1764," stands inside the sentence
    if (comma < 0) t = t.slice(0, m.index);
    else if (rest.length - comma > 25 && !/^, (?:és|s|de|vagy|valamint|and|but|or|hogy|a?mely|ami|aki|which|who)(?!\p{L})/u.test(rest.slice(comma))) t = `${t.slice(0, m.index)}${rest.slice(comma + 1)}`;
  }
  if (asNote) t = t.replace(SO, " → ").replace(/[.…]+$/u, "");
  return capital(t.trim());
}

const YEAR_OR_DATE = rx("(?<![\\p{L}\\d])(?:(?:Kr\\. ?[eu]\\. ?|i\\. ?e\\. ?)?[12]\\d{3}(?!\\d)(?:[–-](?:[12]\\d{3}|\\d{2})(?!\\d))?(?:\\. (?:január|február|március|április|május|június|július|augusztus|szeptember|október|november|december)\\p{L}*(?: \\d{1,2}(?:[–-]\\d{1,2})?)?)?(?:-\\p{L}+| (?:és|and) [12]\\d{3}(?: között)?)?)");
const HU_TERM = /^(?:(?:Az?|Egy)\s)?(\p{L}[\p{L} -]{2,34}?)\s(?:olyan\s|azt jelenti,?\s|az az?\s|nem más,?\s|a testeknek az a\s)/u;
const EN_TERM = /^(?:(?:The|An?)\s)?(\p{L}[\p{L} ’'-]{2,34}?)\s(?:is|are|was|were|means|refers to)\s(?=(?:the|an?|when|how|that)\s)/u;
const NAMED = /(?:^|\s)(\p{L}[\p{L}-]{2,}n[ae]k)\snevez(?:zük|ik|ték)/u;

/** The term, the date or the word that carries the point, in bold */
function marked(text, page, title) {
  const term = text.match(HU_TERM) || text.match(EN_TERM);
  if (term && wordCount(term[1]) <= 4) {
    const rest = text.slice(term[0].length).trim();
    const says = page.hungarian ? text.slice(text.indexOf(term[1]) + term[1].length).trim() : rest;
    return `**${capital(term[1])}**: ${says.replace(/^(?:azt jelenti,? hogy|nem más,? mint)\s+/iu, "")}`;
  }
  const head = text.match(/^([^:]{3,40}):\s/);
  if (head && wordCount(head[1]) <= 5) return `**${head[1]}**${text.slice(head[1].length)}`;
  const spots = [text.match(NAMED), text.match(YEAR_OR_DATE)];
  for (const m of spots) {
    if (!m) continue;
    const word = (m[1] || m[0]).replace(/\.$/, "");
    const at = text.indexOf(word, m.index);
    return `${text.slice(0, at)}**${word}**${text.slice(at + word.length)}`;
  }
  const inTitle = keysOf(title || "", page.key);
  // only as it stands in a dictionary: "erő", not "erővel"
  const candidates = words(text).filter((w) => w.plain.length > 4 && page.key.get(w.plain) === w.plain && page.times.get(w.plain) > 1 && !inTitle.has(w.plain)
    && !(page.hungarian && INFLECTED.test(text.slice(w.start, w.end))));
  if (!candidates.length) return text;
  const heavy = candidates.reduce((a, b) => (page.weight(page.key.get(b.plain)) > page.weight(page.key.get(a.plain)) ? b : a));
  return `${text.slice(0, heavy.start)}**${text.slice(heavy.start, heavy.end)}**${text.slice(heavy.end)}`;
}

// ---------- the sections ----------
/** Neighbouring sentences that share their words stay together. */
function segments(list, page) {
  let groups = [];
  for (const s of list) {
    const before = groups.at(-1);
    if (before && before.at(-1).part === s.part && before.at(-1).item === s.item) before.push(s); else groups.push([s]);
  }
  // one long paragraph has no joints of its own
  if (groups.length < 3) groups = list.map((s) => [s]);
  const target = Math.min(12, Math.max(2, Math.round(list.length / 4)));
  const bag = (g) => { const all = new Map(); for (const s of g) for (const k of s.keys) all.set(k, (all.get(k) || 0) + page.weight(k)); return all; };
  const size = (m) => Math.sqrt([...m.values()].reduce((sum, v) => sum + v * v, 0)) || 1;
  const close = (a, b) => {
    const [x, y] = [bag(a), bag(b)];
    let dot = 0;
    for (const [k, v] of x) dot += v * (y.get(k) || 0);
    // "This…" and "For example" belong to what stands before, a new term starts something new;
    // long groups don't swallow their neighbours
    const bound = leans(b[0].text) || EXAMPLE.test(b[0].text) || CONNECTED.test(b[0].text) ? 0.6 : HU_TERM.test(b[0].text) || EN_TERM.test(b[0].text) ? -0.6 : 0;
    return dot / (size(x) * size(y)) + bound + (Math.min(a.length, b.length) === 1 ? 0.15 : 0) - 0.05 * (a.length + b.length);
  };
  const links = groups.slice(1).map((g, i) => close(groups[i], g));
  while (groups.length > target) {
    const at = links.indexOf(Math.max(...links));
    groups.splice(at, 2, [...groups[at], ...groups[at + 1]]);
    links.splice(at, 1);
    if (at > 0) links[at - 1] = close(groups[at - 1], groups[at]);
    if (at < links.length) links[at] = close(groups[at], groups[at + 1]);
  }
  return groups;
}

const pointsFor = (n, most) => (n <= 2 ? n : Math.min(most, Math.ceil(n * 0.6)));

/** A page that is a list of dates is its own outline */
function datesOf(text) {
  const lines = String(text).slice(0, MOST).split(/\r?\n/).map((l) => l.replace(BULLET, "").trim()).filter(Boolean);
  const all = timelineOf(lines);
  if (!all) return null;
  const pairs = all.map((l) => datedPair(l, true, true));
  if (pairs.filter(Boolean).length < all.length * 0.6) return null;
  return pairs.filter(Boolean).slice(0, 40).map((d) => ({ title: null, main: `**${d.term}** – ${d.meaning.replace(/[.;,]$/, "")}`, points: [] }));
}

/** How many of the asked words a text has */
const about = (text, asked) => asked.filter((t) => words(text).some((w) => w.plain.startsWith(t) || (w.plain.length > 3 && t.startsWith(w.plain)))).length;
/** Only the parts a question is about; all of them when it's about none, or about everything */
function asked(groups, topic) {
  if (!topic.length) return null;
  for (const count of [(g) => about(g.title || "", topic), (g) => g.list.filter((s) => about(s.text, topic)).length]) {
    const top = Math.max(...groups.map(count));
    if (top > 0) { const found = groups.filter((g) => count(g) === top); return found.length < groups.length ? found : null; }
  }
  return null;
}

/**
 * `{topic, gist: [text], sections: [{title, main, points: [text]}], keyWords: [text]}`: a section has a title
 * from the page, or a main point. null when there's too little to outline. `wanted`: the words of the part it's about.
 */
export function outlineOf(text, name = "", wanted = []) {
  const dated = datesOf(text);
  if (dated) return { topic: name, gist: [], sections: dated, keyWords: [] };
  const page = study(text);
  if (!page) return null;
  const { parts, titled, sentences } = page;
  const isTitled = titled.length >= 2;
  const first = parts[0].title;
  const topic = first !== null && (!parts[0].items.length || titled.length === 1) ? first : name;

  const noteOf = (s, list, title) => {
    const before = sentences[s.index - 1];
    const own = marked(shorter(s.text), page, title);
    // "This is called…" says nothing without the sentence it leans on
    if (!leans(s.text) || !before || before.part !== s.part || list.includes(before) || before.text.length + s.text.length > 230) return own;
    return `${shorter(before.text)}; ${own.slice(0, 1).toLowerCase()}${own.slice(1)}`;
  };
  const all = isTitled
    ? parts.map((part, p) => ({ title: part.title || topic, list: sentences.filter((s) => s.part === p) })).filter((g) => g.list.length)
    : segments(sentences, page).map((list) => ({ title: null, list }));
  const found = asked(all, wanted);
  const most = found ? 8 : !isTitled ? 5 : titled.length > 10 ? 3 : 6;
  const sections = (found || all).map(({ title, list }) => {
    // what only sets the scene stays out
    const least = Math.max(0.1, 0.35 * Math.max(...list.map((s) => s.score)));
    const good = list.filter((s) => s.score > least || s.bullet);
    const count = list.every((s) => s.bullet) ? Math.min(list.length, 8) : pointsFor(list.length, most);
    const picked = good.length ? best(good, count) : best(list, 1);
    if (title !== null) return { title, main: null, points: picked.map((s) => noteOf(s, picked, title)) };
    // the rule comes first, what follows from it stands under it
    const main = picked.find((s) => !CONNECTED.test(s.text) && !EXAMPLE.test(s.text)) || picked[0];
    return { title, main: noteOf(main, picked), points: picked.filter((s) => s !== main).map((s) => noteOf(s, picked)) };
  });
  if (found) return { topic, gist: [], sections, keyWords: [] };

  // what the whole page is about, not one of its dates
  const inTopic = keysOf(topic, page.key);
  const whole = sentences.filter((s) => !s.bullet && !leans(s.text) && !CONNECTED.test(s.text) && !/^egy\s/iu.test(s.text) && s.score > 0.1)
    .map((s) => ({ ...s, score: s.score + 1.2 * s.share - (FACT.test(s.text) ? 0.25 : 0) + (SUMS_UP.test(s.text) ? 0.6 : 0) + (s.index === 0 ? 0.3 : 0)
      // what it says about the topic itself: "Az atom az anyag legkisebb része…"
      + (inTopic.has([...s.keys][0]) ? (s.index === 0 ? 1.2 : 0.35) : 0) }));
  const lead = best(whole, 1);
  const second = best(whole.filter((s) => s.index !== lead[0]?.index && (!isTitled || s.part !== lead[0]?.part)), 1);
  const gist = sentences.length >= 8 ? [...lead, ...second].sort((a, b) => a.index - b.index).map((s) => ended(shorter(s.text, false))) : [];
  return { topic, gist, sections, keyWords: keyWords(page, topic) };
}
const ended = (t) => (/[.!?]$/.test(t) ? t : `${t.replace(/[…,;:]+$/u, "")}.`);

/** The words the page keeps coming back to, as they stand in it */
function keyWords(page, topic) {
  const inTopic = keysOf(topic || "", page.key);
  const surface = new Map();
  const base = new Map();
  for (const [word, k] of page.key) base.set(k, Math.min(base.get(k) ?? k.length, inCommon(k, word)));
  for (const s of page.sentences) for (const w of words(s.text)) {
    const k = page.key.get(w.plain);
    if (k !== w.plain) continue;
    // "éghajlata", "éghajlati", "éghajlatot": the word itself is what they share
    const n = page.hungarian && base.get(k) >= 5 && ENDINGS.has(k.slice(base.get(k))) ? base.get(k) : k.length;
    const whole = s.text.slice(w.start, w.start + n);
    // "számát" and "számának" share "számá"
    const as = n < k.length ? whole.replace(/[áé]$/u, "") : whole;
    if (!surface.has(k) || /^\p{Ll}/u.test(as)) surface.set(k, as);
  }
  return [...page.times].filter(([k, n]) => n > 1 && surface.has(k) && !inTopic.has(k) && k.length > 3 && !(page.hungarian && INFLECTED.test(surface.get(k))))
    .sort((a, b) => page.weight(b[0]) - page.weight(a[0]) || page.sentences.findIndex((s) => s.keys.has(a[0])) - page.sentences.findIndex((s) => s.keys.has(b[0])))
    // "vers" says "verse" too
    .reduce((list, [k]) => (list.some((other) => k.startsWith(other) || other.startsWith(k)) ? list : [...list, k]), [])
    .slice(0, 6).map((k) => surface.get(k));
}

/** The sentences that matter most, a few from everywhere on the page, in reading order */
export function essentials(text, count) {
  const page = study(text);
  if (!page) return null;
  const good = (list) => { const own = list.filter((s) => !leans(s.text) && !CONNECTED.test(s.text) && !TALK.test(s.text)); return own.length ? own : list; };
  const groups = page.titled.length >= 2 ? page.parts.map((_, p) => page.sentences.filter((s) => s.part === p)).filter((g) => g.length) : [];
  const firsts = groups.length <= count ? groups.flatMap((g) => best(good(g), 1)) : [];
  const rest = best(good(page.sentences).filter((s) => !firsts.includes(s)), count - firsts.length);
  return [...firsts, ...rest].sort((a, b) => a.index - b.index).map((s) => ended(shorter(s.text, false)));
}

/** The outline as the Coach writes it; null when the page is too short for one */
export function outlineText(text, name, wanted = []) {
  const o = outlineOf(text, name, wanted);
  if (!o) return null;
  const sections = o.sections.map((s, i) => `${i + 1}. ${s.main ?? `**${s.title}**`}${s.points.map((p) => `\n   • ${p}`).join("")}`).join("\n\n");
  return `Topic: ${o.topic}`
    + (o.gist.length ? `\n\nIn short: ${o.gist.join(" ")}` : "")
    + `\n\n${sections}`
    + (o.keyWords.length ? `\n\nKey words: ${o.keyWords.join(" · ")}` : "")
    + `\n\nRecall check: cover this outline and say what belongs to ${o.sections.length === 1 ? "it" : `each of the ${o.sections.length} points`}. Then tap **Quiz me**.`;
}
