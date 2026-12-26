// The thinking part of Session, ported from the Swift app (KeyIdeaEngine,
// AnswerChecker, MemoryCurve). Everything runs in the browser, nothing is uploaded.
//
// The app uses Apple's NaturalLanguage tagger for word types and lemmas. A browser
// has none, so this follows the app's own fallback path: stop words, a tiny
// stemmer and a list of common verbs (the same path the iOS Simulator uses).

export const IDEA_COUNT = 3;
const BLANK = "_____";
/** "This is _____ inertia" asks for nothing: the name is what counts. */
const NEVER_BLANKED = new Set(["called", "named", "known", "used", "made", "given", "defined", "based", "said"]);

// ---------- Sample page (same as the app) ----------

// Word lists in the four languages SESSION is made for, to try the vocabulary
// side. Each has some look-alike words, which SESSION skips because they're easy.
export const SAMPLE_WORDS = [
  { menuTitle: "Try Spanish words", lines: ["Spanish words (quiz Monday!)", "el perro – the dog", "la familia – the family", "la ventana – the window", "el animal – the animal", "el queso – the cheese", "el hotel – the hotel", "la playa – the beach", "el chocolate – the chocolate", "la luna – the moon", "el color – the color", "Tip: el words are masculine, la words feminine"] },
  { menuTitle: "Try English words (for Hungarian speakers)", lines: ["English words (test Thursday!)", "the dog – a kutya", "the window – az ablak", "the hotel – a hotel", "the cheese – a sajt", "the taxi – a taxi", "the moon – a hold", "the park – a park", "the apple – az alma", "the film – a film", "the room – a szoba", "Tip: say every word out loud, twice"] },
  { menuTitle: "Try German words", lines: ["German words (quiz Tuesday!)", "der Hund – the dog", "die Familie – the family", "das Fenster – the window", "das Hotel – the hotel", "der Mond – the moon", "die Musik – the music", "der Strand – the beach", "das Taxi – the taxi", "das Buch – the book", "der Apfel – the apple", "Tip: every noun starts with a capital letter"] },
  { menuTitle: "Try French words", lines: ["French words (quiz Wednesday!)", "le chien – the dog", "la famille – the family", "la plage – the beach", "le taxi – the taxi", "la lune – the moon", "le chocolat – the chocolate", "le fromage – the cheese", "la musique – the music", "le livre – the book", "la pomme – the apple", "Tip: le words are masculine, la words feminine"] },
];

export const SAMPLE = {
  title: "Forces and motion",
  reminder: "(test Friday!!)",
  lines: [
    "Newton found three rules for how things move.",
    "First law: inertia keeps an object still or in motion.",
    "A ball on the floor stays still until you kick it.",
    "Seatbelts stop your motion when a car brakes hard.",
    "Second law: force equals mass times acceleration.",
    "A heavier object needs a bigger force to speed up.",
    "Force is measured in newtons, mass in kilograms.",
    "Third law: every action has an equal and opposite reaction.",
    "A rocket pushes gas down, so the gas pushes it up.",
    "Friction slows down anything that slides.",
    "Remember: F = ma, action = reaction",
  ],
};
// one array, so the page can be told apart from your own notes
SAMPLE.transcript = [`${SAMPLE.title} ${SAMPLE.reminder}`, ...SAMPLE.lines];

// ---------- Word lists (from the app) ----------

const IGNORED_LEMMAS = new Set([
  "be", "have", "do", "get", "make", "use", "start", "also", "so", "every", "all",
  "main", "remember", "thing", "way", "lot", "very", "really", "different", "two", "four",
]);

const STOP_WORDS = {
  en: new Set([
    "the", "and", "for", "but", "nor", "yet", "its", "it's", "has", "had", "was", "were", "are",
    "is", "can", "could", "may", "might", "must", "shall", "should", "will", "would", "not", "all",
    "any", "both", "each", "few", "more", "most", "other", "some", "such", "own", "same", "than",
    "too", "very", "one", "two", "three", "four", "five", "six", "ten", "first", "second",
    "this", "that", "these", "those", "there", "here", "they", "them", "their", "theirs", "she",
    "her", "him", "his", "you", "your", "our", "ours", "who", "whom", "whose", "which", "what",
    "when", "where", "why", "how", "with", "without", "within", "from", "into", "onto", "over",
    "under", "above", "below", "after", "before", "during", "while", "until", "about", "against",
    "between", "through", "because", "since", "like", "unlike", "just", "only", "also", "then",
    "once", "again", "even", "still", "already", "always", "never", "often", "much", "many",
    "lot", "lots", "per", "via", "etc", "out", "off", "down", "upon", "every", "made", "makes",
    "making", "make", "used", "uses", "using", "use", "does", "did", "done", "doing", "been",
    "being", "have", "having", "get", "gets", "got", "way", "ways", "thing", "things",
    "main", "remember", "different", "really", "important", "note", "notes",
    // in notes these are arithmetic ("mass times acceleration"), never the idea
    "times", "plus", "minus",
    // a browser has no word-type tagger, so these small words are listed too
    "until", "unless", "when", "anything", "something", "everything", "nothing", "it",
    "an", "a", "of", "to", "in", "on", "at", "by", "as", "or", "if", "so", "we", "he", "i",
  ]),
  hu: new Set([
    "egy", "egyik", "van", "vannak", "volt", "lesz", "hogy", "nem", "meg", "már", "csak", "mint",
    "ami", "amely", "amelyek", "aki", "akik", "ahol", "amikor", "mert", "vagy", "illetve", "pedig",
    "során", "által", "után", "előtt", "között", "alatt", "felett", "mellett", "minden", "több",
    "sok", "kell", "lehet", "ezt", "azt", "ezek", "azok", "ennek", "annak", "itt", "ott", "is",
    "még", "nagyon", "fontos", "két", "három", "és", "az", "a", "de", "ha", "el", "fel", "be", "ki",
  ]),
};

const COMMON_VERBS = new Set([
  "create", "divide", "copy", "mix", "turn", "absorb", "contain", "happen", "release", "slow",
  "stop", "cross", "halve", "repair", "declare", "cause", "lead", "form", "produce", "become",
  "give", "take", "show", "help", "need", "keep", "allow", "mean", "move", "carry", "change",
  "increase", "decrease", "reduce", "double", "include", "consist", "call", "find", "begin",
  "work", "grow", "split", "join", "break", "build", "connect", "depend", "describe", "explain",
  "occur", "result", "provide", "require", "control", "protect", "store", "transport",
  // a few more that show up in school notes
  "push", "pull", "link", "equal", "measure", "kick", "brake", "slide", "speed", "stay", "act", "found", "add", "raise", "say",
  // irregular past forms, so "It _____ in Britain" isn't asked
  "began", "became", "made", "took", "went", "grew", "gave", "led", "came", "built", "brought", "fought",
  "won", "lost", "wrote", "spoke", "rose", "fell", "held", "kept", "left", "meant", "ran", "sent", "spread",
  "thought", "told", "understood", "broke", "chose", "drew", "drove", "knew", "saw", "showed", "sold", "set",
]);

// adverbs and fillers a tagger would skip
const FILLERS = new Set([
  "around", "later", "fast", "soon", "almost", "quite", "rather", "ever", "well", "across", "away", "instead",
  "exactly", "nearly", "mostly", "usually", "simply", "probably", "especially", "roughly", "deep", "itself", "themselves",
]);

// ---------- Small helpers ----------

const isUpper = (ch) => ch !== ch.toLowerCase() && ch === ch.toUpperCase();
const isDigit = (ch) => /\p{N}/u.test(ch);

function intersectionSize(a, b) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n;
}

function jaccard(a, b) {
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersectionSize(a, b) / union;
}

export function englishStem(word) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && (word.endsWith("sses") || word.endsWith("xes") || word.endsWith("ches") || word.endsWith("shes"))) {
    return word.slice(0, -2);
  }
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us") && !word.endsWith("is")) {
    return word.slice(0, -1);
  }
  return word;
}

// Short notes are easy to misjudge, so the language is decided once per page.
export function dominantLanguage(text) {
  const words = text.toLowerCase().match(/\p{L}+/gu) || [];
  let en = 0, hu = 0;
  for (const w of words) {
    if (STOP_WORDS.en.has(w)) en++;
    if (STOP_WORDS.hu.has(w)) hu++;
  }
  if (/[őű]/i.test(text)) hu += 3;
  return hu > en ? "hu" : "en";
}

// Words that carry meaning, with a simple lemma for each.
export function contentLemmas(text, language = "en") {
  const stop = STOP_WORDS[language] || new Set();
  const words = [];
  for (const match of text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu)) {
    const surface = match[0];
    const lower = surface.toLowerCase();
    if (!/\p{L}/u.test(surface) || stop.has(lower)) continue;
    const isAcronym = surface.length >= 2 && [...surface].every((c) => isUpper(c) || isDigit(c));
    if (surface.length < 3 && !isAcronym) continue;
    const lemma = language === "en" ? englishStem(lower) : lower;
    if (IGNORED_LEMMAS.has(lemma) || (language === "en" && FILLERS.has(lower))) continue;
    // "powered", "carried", "moved" are actions, not the idea's key word
    const looksLikeVerb = COMMON_VERBS.has(lemma) || (language === "en" && lower.length > 4 && lower.endsWith("ed") && !lower.endsWith("eed"));
    words.push({ surface, lemma, index: match.index, isNounOrAdjective: !looksLikeVerb });
  }
  return words;
}

// ---------- Topic and sentence units ----------

// A first line without sentence punctuation is treated as the note's title.
export function topic(lines) {
  const first = (lines[0] || "").trim();
  if (!first || first.length > 60 || first.endsWith(".")) return "your notes";
  // "la fresa – the strawberry" is a word, not a title
  if (lines.length > 1 && / [–—=→] | - /.test(first) && first.split(/\s+/).length <= 9 && !first.includes("(")) return "your notes";
  let title = first;
  const paren = title.indexOf("(");
  if (paren >= 0) title = title.slice(0, paren);
  for (const separator of ["—", "–", " - ", ":"]) {
    const at = title.indexOf(separator);
    if (at >= 0) {
      const tail = title.slice(at + separator.length).trim();
      if (tail.length >= 3) title = tail;
      break;
    }
  }
  title = title.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, "");
  return title.length >= 3 ? title : "your notes";
}

function startsNewBlock(line, previous) {
  const last = previous[previous.length - 1];
  if (last && ".!?:;".includes(last)) return true;
  const first = line[0];
  if (!first) return true;
  return isUpper(first) || isDigit(first) || "-•*–—>".includes(first);
}

function splitSentences(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const seg = new Intl.Segmenter("en", { granularity: "sentence" });
    return [...seg.segment(text)].map((s) => ({ start: s.index, end: s.index + s.segment.length, text: s.segment }));
  }
  const out = [];
  const re = /[^.!?]+[.!?]*\s*/g;
  let m;
  while ((m = re.exec(text))) out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  return out;
}

// Splits the page into sentences and remembers which lines each one covers.
export function sentenceUnits(lines) {
  const bodyStart = topic(lines) !== "your notes" ? 1 : 0;
  const body = [];
  for (let i = bodyStart; i < lines.length; i++) {
    const text = lines[i].trim();
    if (text) body.push({ index: i, text });
  }
  if (!body.length) return [];
  const language = dominantLanguage(body.map((l) => l.text).join(" "));

  const blocks = [];
  for (const line of body) {
    const lastBlock = blocks[blocks.length - 1];
    const previous = lastBlock && lastBlock[lastBlock.length - 1];
    if (previous && !startsNewBlock(line.text, previous.text)) lastBlock.push(line);
    else blocks.push([line]);
  }

  const raw = [];
  for (const block of blocks) {
    let joined = "";
    const ranges = [];
    for (const line of block) {
      if (joined) joined += " ";
      const start = joined.length;
      joined += line.text;
      ranges.push({ index: line.index, start, end: joined.length });
    }
    for (const s of splitSentences(joined)) {
      const covered = ranges.filter((r) => r.start < s.end && s.start < r.end).map((r) => r.index);
      const text = s.text.trim();
      if (covered.length > 3) {
        // a "sentence" this long is really a list, keep its lines apart
        for (const i of covered) raw.push({ text: lines[i].trim(), lines: [i] });
      } else if (text) {
        raw.push({ text, lines: covered });
      }
    }
  }

  return raw
    .map((u) => {
      const lemmas = contentLemmas(u.text, language);
      if (u.text.split(/\s+/).length < 4 || lemmas.length < 2) return null;
      return { text: u.text, lineIndices: u.lines, lemmas: new Set(lemmas.map((w) => w.lemma)), language };
    })
    .filter(Boolean);
}

// ---------- Ranking: TextRank + information density + MMR ----------

function textRankSimilarity(a, b) {
  const overlap = intersectionSize(a, b);
  if (!overlap) return 0;
  return overlap / (Math.log(a.size + 1) + Math.log(b.size + 1));
}

export function textRank(units) {
  const n = units.length;
  const weights = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (i !== j) weights[i][j] = textRankSimilarity(units[i].lemmas, units[j].lemmas);

  const damping = 0.85;
  let scores = new Array(n).fill(1);
  const outgoing = weights.map((row) => row.reduce((a, b) => a + b, 0));
  for (let iter = 0; iter < 40; iter++) {
    const next = new Array(n).fill(1 - damping);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (weights[j][i] > 0 && outgoing[j] > 0) next[i] += (damping * weights[j][i]) / outgoing[j] * scores[j];
    scores = next;
  }
  return { weights, scores };
}

export function rankedUnitIndices(units, limit) {
  const n = units.length;
  if (!n) return [];
  const { scores } = textRank(units);

  // centrality alone likes vague overview sentences, so it's weighted by
  // how much specific information each sentence carries (mean IDF)
  const df = new Map();
  for (const u of units) for (const l of u.lemmas) df.set(l, (df.get(l) || 0) + 1);
  const density = units.map((u) => {
    const idf = [...u.lemmas].map((l) => Math.log(n / (df.get(l) || 1)));
    return idf.length ? idf.reduce((a, b) => a + b, 0) / idf.length : 0;
  });
  const maxScore = Math.max(...scores, Number.EPSILON);
  const maxDensity = Math.max(...density, Number.EPSILON);
  const relevance = scores.map((s, i) => Math.sqrt((s / maxScore) * (density[i] / maxDensity)));

  const lambda = 0.7;
  const selected = [];
  const remaining = new Set(units.map((_, i) => i));
  const mmr = (i) => {
    const redundancy = selected.length ? Math.max(...selected.map((s) => jaccard(units[i].lemmas, units[s].lemmas))) : 0;
    return lambda * relevance[i] - (1 - lambda) * redundancy;
  };
  while (selected.length < Math.min(limit, n)) {
    let best = null;
    for (const i of remaining) if (best === null || mmr(i) > mmr(best)) best = i;
    if (best === null) break;
    selected.push(best);
    remaining.delete(best);
  }
  return selected.sort((a, b) => a - b);
}

// How central each line is (0...1), for the "finding what matters" pulse.
// The graph behind the ranking, in page lines, so it can be drawn on the notes:
// which lines are connected (and how strongly), and how central each line is.
export function sentenceGraph(lines, maxLinks = 16) {
  const units = sentenceUnits(lines);
  if (units.length < 2) return { links: [], importance: {} };
  const { weights, scores } = textRank(units);
  const strongest = Math.max(0, ...weights.flat());
  if (!strongest) return { links: [], importance: {} };
  const links = [];
  units.forEach((unit, i) => {
    for (let j = i + 1; j < units.length; j += 1) {
      // a sentence over several lines is drawn from its first line
      const [from, to] = [unit.lineIndices[0], units[j].lineIndices[0]];
      if (weights[i][j] > 0 && from !== to) links.push({ from, to, strength: weights[i][j] / strongest });
    }
  });
  const top = Math.max(...scores, Number.EPSILON);
  const importance = {};
  units.forEach((u, i) => u.lineIndices.forEach((line) => (importance[line] = scores[i] / top)));
  // only the strongest ones, otherwise it's just noise
  return { links: links.sort((a, b) => b.strength - a.strength).slice(0, maxLinks), importance };
}

// For every key idea, the other sentence it's most connected to that isn't a key
// idea itself. That's usually the example that goes with it.
export function strongestNeighbours(lines, ideas) {
  const units = sentenceUnits(lines);
  if (units.length < 2) return {};
  const { weights } = textRank(units);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const ideaUnits = ideas
    .map((idea) => ({ idea: idea.id, unit: units.findIndex((u) => same(u.lineIndices, idea.lineIndices)) }))
    .filter((x) => x.unit >= 0);
  const ideaSet = new Set(ideaUnits.map((x) => x.unit));
  const used = new Set();
  const result = {};
  for (const { idea, unit } of ideaUnits) {
    const candidates = units.map((_, i) => i).filter((i) => !ideaSet.has(i) && weights[unit][i] > 0);
    const fresh = candidates.filter((i) => !used.has(i));
    const pool = fresh.length ? fresh : candidates;
    if (!pool.length) continue;
    const best = pool.reduce((a, b) => (weights[unit][b] > weights[unit][a] ? b : a));
    used.add(best);
    result[idea] = units[best].text;
  }
  return result;
}

// The sentences on the page that best match a question, for "ask about your notes".
export function bestSentences(lines, question, count = 2) {
  const units = sentenceUnits(lines);
  if (!units.length) return [];
  const asked = new Set(contentLemmas(question, units[0].language).map((w) => w.lemma));
  if (!asked.size) return [];
  return units
    .map((u, i) => ({ text: u.text, score: intersectionSize(asked, u.lemmas) / Math.sqrt(u.lemmas.size), i }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.text);
}

// ---------- Cloze cards ----------

// Blanks out the idea's most distinctive word, the one that belongs to this
// sentence rather than to the whole page.
function cloze(idea, language, df, usedAnswers) {
  const sentence = idea.sentence;
  const excluded = [];
  const colon = sentence.indexOf(":");
  if (colon >= 0 && colon <= 30) excluded.push([0, colon]);
  const parens = /\([^)]*\)/g;
  let p;
  while ((p = parens.exec(sentence))) excluded.push([p.index, p.index + p[0].length]);

  const isExcluded = (word) => {
    const at = word.index;
    const before = at > 0 ? sentence[at - 1] : " ";
    const after = sentence[at + word.surface.length] || " ";
    if (before === "-" || after === "-") return true;
    return excluded.some(([s, e]) => at >= s && at < e);
  };
  // the subject is the last resort, also after a leading article ("A növények…", "The cell…")
  const subjectAt = (sentence.match(/^(?:A|Az|Egy|The|An?)\s+/) || [""])[0].length;
  const position = (word) => (word.index === 0 || word.index === subjectAt ? Number.MAX_SAFE_INTEGER - 1 : word.index);
  // without a word-type tagger, short Hungarian words are mostly verbs and particles ("vesz", "ad")
  const minLength = language === "hu" ? 5 : 3;

  const candidates = contentLemmas(sentence, language)
    .filter((w) => w.isNounOrAdjective && !usedAnswers.has(w.lemma) && !isExcluded(w) && w.surface.length >= minLength && !NEVER_BLANKED.has(w.surface.toLowerCase()))
    .sort((a, b) => {
      const left = df.get(a.lemma) || 0;
      const right = df.get(b.lemma) || 0;
      return left === right ? position(a) - position(b) : left - right;
    });

  const answer = candidates[0];
  if (!answer) {
    return { id: idea.id, question: "Explain this idea in your own words.", answer: sentence, context: sentence };
  }
  usedAnswers.add(answer.lemma);
  const question = sentence.slice(0, answer.index) + BLANK + sentence.slice(answer.index + answer.surface.length);
  return { id: idea.id, question, answer: answer.surface, context: sentence };
}

const lowercasedFirstWord = (text) => {
  const first = text.split(/\s/)[0];
  if (!first || !isUpper(first[0])) return text;
  if (first.length > 1 && [...first].every((c) => isUpper(c) || isDigit(c))) return text;
  return text[0].toLowerCase() + text.slice(1);
};

// ---------- Word lists ("la fresa – the strawberry") ----------
// A page of vocabulary is learned word by word. Look-alike words ("el tomate –
// the tomato") are easy, so the three picked are the ones that need practice.
const SEPARATORS = [" – ", " — ", " - ", " = ", " → ", " -> ", ": ", "\t"];
const isShortPart = (text) => {
  const words = text.split(/\s+/).filter(Boolean);
  return words.length >= 1 && words.length <= 4 && text.length <= 32 && !text.includes("=");
};

export function vocabularyPairs(lines) {
  const start = topic(lines) !== "your notes" ? 1 : 0; // the title line isn't a word
  const found = [];
  for (let index = start; index < lines.length; index++) {
    const line = lines[index];
    for (const sep of SEPARATORS) {
      const at = line.indexOf(sep);
      if (at < 0) continue;
      const term = line.slice(0, at).trim();
      const meaning = line.slice(at + sep.length).trim().replace(/^[.,;\s]+|[.,;\s]+$/g, "");
      if (isShortPart(term) && isShortPart(meaning)) { found.push({ line: index, term, meaning }); break; }
    }
  }
  const body = Math.max(lines.length - start, 1);
  return found.length >= 4 && found.length >= body * 0.6 ? found : null;
}

const core = (text) => withoutArticle(normalized(text));
function wordDifficulty(pair) {
  const term = core(pair.term);
  const meaning = core(pair.meaning);
  return editDistance(term, meaning) / Math.max(term.length, meaning.length, 1);
}

function vocabularyDistillation(lines, pairs, pageTopic, count) {
  const chosen = pairs
    .slice()
    .sort((a, b) => {
      const da = wordDifficulty(a), db = wordDifficulty(b);
      if (Math.abs(da - db) > 0.001) return db - da;               // least alike first
      if (core(a.term).length !== core(b.term).length) return core(b.term).length - core(a.term).length;
      return a.line - b.line;
    })
    .slice(0, count)
    .sort((a, b) => a.line - b.line);
  const ideas = chosen.map((p, i) => ({ id: i, sentence: lines[p.line].trim(), lineIndices: [p.line] }));
  // producing the word is harder (and more useful) than recognising it
  const prompts = chosen.map((p, i) => ({ id: i, question: `${p.meaning} = ${BLANK}`, answer: p.term, context: `${p.term} – ${p.meaning}` }));
  return {
    topic: pageTopic,
    ideas,
    prompts,
    vocabulary: true,
    wordCount: pairs.length,
    firstStep: `Say these ${chosen.length} words out loud, twice each: the word, then what it means.`,
    smallerStep: "Say just the first word out loud, twice. That’s all.",
  };
}

// Three key ideas, one tiny first step and three recall cards.
export function distill(lines, count = IDEA_COUNT) {
  const pageTopic = topic(lines);
  const pairs = vocabularyPairs(lines);
  if (pairs) return vocabularyDistillation(lines, pairs, pageTopic, count);
  const units = sentenceUnits(lines);
  const ranked = rankedUnitIndices(units, count);
  const ideas = ranked.map((u, position) => ({ id: position, sentence: units[u].text, lineIndices: units[u].lineIndices }));

  const df = new Map();
  for (const u of units) for (const l of u.lemmas) df.set(l, (df.get(l) || 0) + 1);
  const language = units[0]?.language || "en";
  const used = new Set();
  const prompts = ideas.map((idea) => cloze(idea, language, df, used));

  return {
    topic: pageTopic,
    ideas,
    prompts,
    firstStep: `Read these ${ideas.length} highlighted ideas about ${lowercasedFirstWord(pageTopic)} — once, out loud if you can.`,
    smallerStep: ideas.length ? `Read just the first highlighted idea. One sentence, that’s all.` : "",
  };
}

// ---------- Answer checking (small typos are fine) ----------

const ARTICLES = new Set([
  "the", "a", "an", "to", "el", "la", "los", "las", "un", "una",
  "der", "die", "das", "den", "dem", "ein", "eine", "einen", "le", "les", "l", "une", "des", "az", "egy",
]);

export function canCheck(prompt) {
  return prompt.question.includes(BLANK) && prompt.answer.trim().split(/\s+/).length <= 3;
}

export function normalized(text) {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function withoutArticle(text) {
  const words = text.split(" ");
  return words.length > 1 && ARTICLES.has(words[0]) ? words.slice(1).join(" ") : text;
}

const tolerance = (expected) => (expected.length <= 4 ? 0 : expected.length <= 8 ? 1 : 2);

export function editDistance(a, b) {
  a = [...a]; b = [...b];
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

export function isCorrect(attempt, answer) {
  const given = normalized(attempt);
  const expected = normalized(answer);
  if (!given || !expected) return false;
  if (given === expected) return true;
  const bare = withoutArticle(expected);
  if (bare !== expected && isCorrect(attempt, bare)) return true;
  const allowed = tolerance(expected);
  if (editDistance(given, expected) <= allowed) return true;
  // "the inertia" should count too
  const words = given.split(" ");
  const width = expected.split(" ").length;
  for (let start = 0; start + width <= words.length && words.length > width; start++) {
    if (editDistance(words.slice(start, start + width).join(" "), expected) <= allowed) return true;
  }
  return false;
}

// ---------- Forgetting curve (a simple model, not a measurement) ----------

const REVIEW_LEVEL = 0.8;
const CURVE_DAYS = 14;

function schedule(first, gap) {
  gap = Math.max(gap, 1);
  let day = first;
  if (day <= 0) { gap *= 2; day = gap; }
  const result = [day];
  while (day <= CURVE_DAYS) { gap *= 2; day += gap; result.push(day); }
  return result;
}

export const curveWithReviews = (first, gap) => curveAt(schedule(first, gap));

// The same for any review days, like the ones planned around a test
export function curveAt(days) {
  const points = [];
  let start = 0;
  for (const review of days.filter((d) => d > 0)) {
    const strength = (review - start) / Math.log(1 / REVIEW_LEVEL);
    const stop = Math.min(review, CURVE_DAYS);
    for (let day = start; day < stop - 0.001; day += 0.1) points.push({ day, memory: Math.exp(-(day - start) / strength) });
    points.push({ day: stop, memory: Math.exp(-(stop - start) / strength) });
    if (review > CURVE_DAYS) break;
    points.push({ day: review, memory: 1, review: true });
    start = review;
  }
  return points;
}

export function curveWithoutReviews(first, gap) {
  const firstGap = schedule(first, gap)[0] || 1;
  const strength = firstGap / Math.log(1 / REVIEW_LEVEL);
  const points = [];
  for (let day = 0; day <= CURVE_DAYS + 0.001; day += 0.1) points.push({ day, memory: Math.exp(-day / strength) });
  return points;
}

export function leftWithoutReviews(first, gap) {
  const points = curveWithoutReviews(first, gap);
  return Math.round(points[points.length - 1].memory * 100);
}

export const CURVE_SPAN = CURVE_DAYS;
