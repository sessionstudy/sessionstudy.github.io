// What the Study Coach says, without any screen: the app's offline coach
// (StudyCoachOfflineResponder, CoachReplies, CoachNotes, CoachQuiz and CoachSmallTalk),
// so the web gives the same answers to the same questions.
import * as E from "./engine.js";
import * as D from "./data.js";
import { topicsFrom, withoutBullet } from "./autopilot.js";
import { ALL_CARDS, MAX_CARDS, cardsAbout, cardsFrom, isWhole, termCount } from "./cardmaker.js";
import { asksForEssence, isRequest, lastMade, read as readRequest, styleSaid } from "./request.js";
import { LEANS, flat as flatOf, has as hasWords, words as coachWords, same as sameStem } from "./coachtext.js";
import { answer as brainAnswer, honest, topicsOf as topicsIn, exampleFrom, hasOwnContent, goesOn, kindOf } from "./brain.js";
import { ideasOn, studyHelp } from "./study.js";
import { essentials, outlineText } from "./outline.js";
import { mathsAnswer } from "./maths.js";

// eye.fill, and eye.slash.fill once the answers are open
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 5C6.6 5 2.6 8.9 1.2 11.3a1.4 1.4 0 0 0 0 1.4C2.6 15.1 6.6 19 12 19s9.4-3.9 10.8-6.3a1.4 1.4 0 0 0 0-1.4C21.4 8.9 17.4 5 12 5Z"/><circle class="cut" cx="12" cy="12" r="4"/><circle class="f" cx="12" cy="12" r="1.7"/><path class="slash cut" d="M5.2 3.2 20.8 18.8"/><path class="slash" d="M4 4.4 19.6 20"/></svg>';

const BLANK = "_____";
const s1 = (n, one = "", many = "s") => (n === 1 ? one : many);

// ---------- the tools ----------
export const TOOLS = {
  outline: { title: "Smart outline", prompt: "Make an outline of these notes.", needsNotes: true },
  summary: { title: "Summary", prompt: "Summarize these notes.", needsNotes: true },
  quiz: { title: "Quiz me", prompt: "Quiz me on these notes.", needsNotes: true },
  flashcards: { title: "Flashcards", prompt: "Make flashcards from these notes.", needsNotes: true },
  keyTerms: { title: "Key terms", prompt: "What are the key terms here?", needsNotes: true },
  practiceExam: { title: "Practice exam", prompt: "Write me a practice exam with a marking guide.", needsNotes: true },
  examPlan: { title: "Exam plan", prompt: "Plan my revision for my next exam." },
  explain: { title: "Explain", prompt: "Explain these notes simply.", needsNotes: true },
  weakSpots: { title: "Weak spots", prompt: "What are my weak spots?" },
  prioritize: { title: "What next?", prompt: "What should I study next?" },
};

// lowercase, no accents, no punctuation
const folded = (t) => String(t).toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");
const wordsOf = (t) => folded(t).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

const QUESTION = "how what why when who where which is are does did miert hogyan mi mikor ki hol".split(" ");
/** What a message asks to be made. Only whole words count, and a question about an exam isn't a wish for one. */
export function inferTool(text) {
  const flat = flatOf(text);
  const has = (list) => hasWords(list, flat);
  const isQuestion = QUESTION.some((w) => flat.startsWith(` ${w} `));
  if (has(["practice exam", "practice examination", "practice test", "practice paper", "practice worksheet", "mock exam", "mock paper",
    "mock test", "sample exam", "sample test", "question paper", "exam from my", "exam from the", "test from my", "test from the",
    "probavizsga", "probavizsgat", "proba dolgozat", "probadolgozat", "probadolgozatot", "gyakorlo feladatsor", "feladatsor", "feladatsort"])) return "practiceExam";
  const planned = ["exam", "exams", "test", "tests", "revision", "revise", "study", "studying", "learning"];
  if (has(["plan", "schedule", "prepare for", "preparing for"]) && has(planned) && !has(["what is", "what are"])) return "examPlan";
  if (has(["tanulasi terv", "tanulasi tervet", "keszits tervet", "csinalj tervet", "keszulesi terv", "keszulesi tervet"])) return "examPlan";
  if (!isQuestion && has(["exam", "test", "worksheet", "dolgozatot", "vizsgat", "tesztet"])
    && has(["build", "create", "generate", "make", "prepare", "write", "give me", "csinalj", "keszits", "irj", "adj"])) return "practiceExam";
  if (has(["outline", "outlines", "vazlat", "vazlatot", "vazlata"])) return "outline";
  if (has(["summarize", "summarise", "summary", "sum up", "key ideas", "essential ideas", "osszefoglalo", "osszefoglalot", "osszefoglalas", "osszefoglalast", "foglald ossze", "osszefoglalnad", "osszegezd"]) || asksForEssence(flat)) return "summary";
  if (has(["flashcard", "flashcards", "flash card", "flash cards", "memory card", "memory cards", "tanulokartya", "tanulokartyak", "tanulokartyakat", "szokartyak", "szokartyakat", "kartyakat",
    "fogalomkartya", "fogalomkartyat", "fogalomkartyak", "fogalomkartyakat", "fogalom kartya", "fogalom kartyat", "fogalom kartyak", "fogalom kartyakat", "tanulokartyat", "szokartya", "szokartyat",
    "concept card", "concept cards", "study card", "study cards", "make cards", "create cards", "cards from", "cards of", "csinalj kartyat", "keszits kartyat", "kerdes valasz kartya", "kerdes valasz kartyak"])) return "flashcards";
  if (has(["key term", "key terms", "key word", "key words", "keywords", "vocabulary", "definitions", "kulcsszavak", "kulcsszavakat", "kulcsfogalmak", "kulcsfogalmakat", "fogalmak", "fogalmakat"])) return "keyTerms";
  if (has(["quiz", "quizzes", "test me", "ask me", "recall question", "recall questions", "kviz", "kvizt", "kvizzel", "kerdezz", "kikerdez", "kikerdeznel", "kikerdezel", "tesztelj"])) return "quiz";
  if (has(["explain", "teach me", "simplify", "magyarazd", "magyarazz", "elmagyarazod", "elmagyaraznad"])) return "explain";
  if (has(["weak spot", "weak spots", "weak point", "weak points", "weakest", "my mistake", "my mistakes", "am i struggling", "gyenge pontjaim", "gyenge pontom", "gyengesegeim", "hibaim", "miben vagyok gyenge"])) return "weakSpots";
  if (has(["what next", "what should i study", "what should i do", "what do i do next", "where should i start", "where do i start", "prioritize", "prioritise", "mit tanuljak", "mivel kezdjem", "mi legyen a kovetkezo"])) return "prioritize";
  return null;
}

// ---------- what it knows about the student ----------
export const SAVED_ANSWER = "Coach: ";
export const asDocument = (n) => ({ id: n.id, subject: n.subject || "", title: n.title, text: D.noteWords(n), stored: true });
export const documents = () => D.library.all().filter((n) => D.noteWords(n).trim() && !String(n.title).startsWith(SAVED_ANSWER)).reverse().map(asDocument);

const RANK = { high: 3, normal: 2, low: 1 };
export const openTasks = () => D.tasks.all().filter((t) => !t.done && !t.archivedAt)
  .sort((a, b) => (RANK[b.priority || "normal"] - RANK[a.priority || "normal"]) || `${a.due}T${a.time || "18:00"}`.localeCompare(`${b.due}T${b.time || "18:00"}`));
export const upcomingTests = () => D.tests.all().filter((t) => t.date >= D.today() && t.status !== "completed").sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
export const dueCount = () => D.dueCards().length;

// "today", "tomorrow", "on Tuesday", "on Dec 22"
export function whenIs(day) {
  const days = D.daysBetween(D.today(), day);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 7) return `on ${D.weekdayLong(day)}`;
  return `on ${D.toDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

const IGNORED = new Set(("about after also and answer are can coach could create does exam explain for from give have help how into make material mock more notes "
  + "please practice quiz selected show study tell that the their then these this using test want what when where which why with worksheet would you your").split(" "));
const ALIASES = { maths: "math", mathematical: "math", bio: "biology", chem: "chemistry", coding: "computer", programming: "computer" };
function token(t) {
  if (t.length > 5 && t.endsWith("ies")) return `${t.slice(0, -3)}y`;
  if (t.length > 5 && t.endsWith("ing")) return t.slice(0, -3);
  if (t.length > 4 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}
const tokens = (t) => new Set(wordsOf(t).filter((w) => w.length >= 3 && !IGNORED.has(w)).map((w) => ALIASES[w] || token(w)));

function documentScore(doc, query) {
  if (!query.size) return 0;
  const title = tokens(doc.title);
  const subject = tokens(doc.subject || "General");
  const body = tokens(doc.text.slice(0, 40000));
  let score = 0;
  for (const q of query) score += (subject.has(q) ? 8 : 0) + (title.has(q) ? 5 : 0) + (body.has(q) ? 1 : 0);
  return score;
}
export function relevantDocuments(prompt, attachment = null, limit = 3) {
  const query = tokens(prompt);
  const found = documents().filter((d) => d.id !== attachment?.id)
    .map((doc) => ({ doc, score: documentScore(doc, query) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title))
    .map((x) => x.doc);
  return [...(attachment ? [attachment] : []), ...found].slice(0, limit);
}

// ---------- small talk ----------
const PHRASES = [
  ["whoAreYou", ["who are you", "what are you", "what can you do", "what do you do", "how can you help", "can you help me", "help me", "help", "ki vagy", "mit tudsz", "miben tudsz segiteni", "mire vagy kepes", "segits", "segitseg"]],
  ["howAreYou", ["how are you", "how are u", "how r u", "how s it going", "hows it going", "how is it going", "how do you do", "hogy vagy", "hogy vagytok", "mi ujsag", "mizu", "mi a helyzet", "que tal", "wie geht s", "wie gehts", "ca va"]],
  ["thanks", ["thank you", "thank u", "thanks", "thx", "ty", "tysm", "cheers", "koszonom", "koszonjuk", "koszi", "koszike", "kosz", "merci", "gracias", "danke"]],
  ["greeting", ["good morning", "good afternoon", "good evening", "what s up", "whats up", "jo reggelt", "jo napot", "jo estet", "guten tag", "buenos dias", "hello", "helo", "hi", "hey", "heya", "hiya", "yo", "sup", "hallo", "hola", "bonjour", "salut", "ciao", "szia", "sziasztok", "szio", "szius", "hali", "halo", "csa", "cso", "csao", "szevasz", "udv", "morning"]],
].flatMap(([kind, list]) => list.map((p) => ({ kind, words: p.split(" ") }))).sort((a, b) => b.words.length - a.words.length);
const FILLER = ("there again so much very a lot coach session guys everyone all and es my friend bro dear oh well today you u too ok okay oke szepen nagyon neked is te").split(" ");
const squeezed = (w) => w.replace(/(.)\1+/gu, "$1"); // "sziaaa" and "hellooo" are still hello
const sameWord = (a, b) => a === b || squeezed(a) === squeezed(b);

// Only when the whole message is small talk: "hi, what is inertia?" is a question.
export function smallTalk(text) {
  const t = wordsOf(text);
  if (!t.length || t.length > 8) return null;
  const found = new Set();
  let i = 0;
  while (i < t.length) {
    const match = PHRASES.find((p) => i + p.words.length <= t.length && p.words.every((w, k) => sameWord(t[i + k], w)));
    if (match) { found.add(match.kind); i += match.words.length; } else if (FILLER.some((f) => sameWord(t[i], f))) i += 1;
    else return null;
  }
  return ["whoAreYou", "howAreYou", "thanks", "greeting"].find((k) => found.has(k)) || null;
}

const testSoon = () => upcomingTests().find((t) => D.daysBetween(D.today(), t.date) <= 14) || null;

function nudge(attachment) {
  if (attachment) return `You’ve got **“${attachment.title}”** open. Want me to explain it simply, or quiz you on it?`;
  const test = testSoon();
  if (test) return `Your **${test.title}** is ${whenIs(test.date)}. Want a revision plan for it?`;
  const n = dueCount();
  if (n) return `**${n} card${s1(n, " is", "s are")}** back today. Ask me what to do next and we’ll start there.`;
  return "Ask me about anything you’re learning, or tap an idea below.";
}

function smallTalkReply(kind, attachment) {
  if (kind === "greeting") return `Hi! I’m your study coach. I work right here on your device, with your notes and plans.\n\n${nudge(attachment)}`;
  if (kind === "thanks") return attachment ? "You’re welcome! Want a quick quiz so it sticks? Tap **Quiz me**." : "You’re welcome! Ask me anything else, whenever you need.";
  if (kind === "howAreYou") return `I’m good, thanks for asking, and ready when you are.\n\n${nudge(attachment)}`;
  return `### I’m SESSION, your study coach
I run privately on this device, and I know your notes, cards and plans.
- **Explain** anything you’re stuck on, in simple words
- **Quiz me** on your notes, then see what you missed
- **Plan** your revision before a test
- **What next?** when you don’t know where to start

${nudge(attachment)}`;
}

// the taps under a small-talk answer
export function suggestions(attachment) {
  return [
    ...(attachment ? [{ title: "Explain it simply", icon: "wand", tool: "explain" }] : testSoon() ? [{ title: "Plan for my test", icon: "calClock", tool: "examPlan" }] : []),
    { title: "Quiz me", icon: "quiz", tool: "quiz" },
    { title: "What next?", icon: "next", tool: "prioritize" },
  ];
}

// ---------- what a message means after the ones before it ----------

/** "Yes please" to what the Coach offered at the end of its answer */
const AGREEING = ["yes", "yeah", "yep", "sure", "please", "do it", "let s go", "igen", "persze", "kerlek", "johet", "mehet"];
const OKAY = ["ok", "okay", "oke"];
function acceptedOffer(text, messages) {
  const offer = messages.filter((m) => !m.me).pop()?.text.slice(-160);
  // "ok" says yes to a question, but only "I see" to an answer
  const isYes = hasWords(AGREEING, flatOf(text));
  if (text.length >= 40 || !(isYes || hasWords(OKAY, flatOf(text))) || hasOwnContent(text, [...AGREEING, ...OKAY]) || !offer) return null;
  if (offer.includes("revision plan for it?")) return "examPlan";
  if (offer.includes("Want me to explain it simply")) return "explain";
  return isYes && offer.includes("Quiz me**") ? "quiz" : null;
}

/** "Harder", "another one", "shorter please": the same thing again, changed */
const CHANGING = ["harder", "easier", "simpler", "shorter", "longer", "another", "again", "new", "different", "one more", "more questions", "more cards", "more terms",
  "redo", "continue", "the same", "nehezebb", "nehezebbet", "konnyebb", "konnyebbet", "egyszerubb", "rovidebb", "rovidebbet", "hosszabb", "masik",
  "masikat", "megint", "ujra", "meg egyet", "meg egy"];
function previousTool(text, messages) {
  const flat = flatOf(text);
  if (!hasWords(CHANGING, flat) || hasWords(["example", "examples", "pelda", "peldat"], flat) || hasOwnContent(text, [...CHANGING, "cards", "terms", "card"])) return null;
  return lastMade(messages.slice(0, -1));
}

/** What the last message wants, read together with the ones before it. */
const requestIn = (messages) => readRequest(messages, inferTool(messages.filter((m) => m.me).pop()?.text || ""));
export function resolvedTool(messages, tool = null) {
  if (tool) return tool;
  const latest = messages.filter((m) => m.me).pop()?.text || "";
  return requestIn(messages).tool || acceptedOffer(latest, messages) || previousTool(latest, messages);
}
const MADE_OF_A_PAGE = ["outline", "summary", "flashcards", "keyTerms", "practiceExam"];
/** With no notes open: what's asked to be made of a page, and the page the words mean, if any */
export function pageFor(messages, tool = null) {
  const wanted = resolvedTool(messages, tool);
  if (!MADE_OF_A_PAGE.includes(wanted) || (!tool && smallTalk(messages[messages.length - 1].text))) return { wanted: null, page: null };
  return { wanted, page: relevantDocuments(effectivePrompt(messages))[0] || null };
}
function effectivePrompt(messages) {
  const mine = messages.filter((m) => m.me).map((m) => m.text.trim()).filter(Boolean);
  const latest = mine[mine.length - 1] || "";
  if (mine.length < 2 || !goesOn(latest)) return latest;
  // "make cards of it" isn't a topic: what it was about stands before it
  const topic = mine.slice(0, -1).reverse().find((t) => hasOwnContent(t) && !isRequest(t)) || mine[mine.length - 2];
  return `Previous topic: ${topic.slice(-1200)}\nCurrent follow-up: ${latest.slice(0, 800)}`;
}

// ---------- the notes as main ideas with their details ----------
const linesOf = (doc) => doc.text.slice(0, 15000).split(/\r?\n/).map(withoutBullet);
const hasGap = (p) => Boolean(p && p.question.includes(BLANK));
const sameLines = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const bolded = (word, sentence) => {
  if (!word || word.length < 2) return sentence;
  const at = folded(sentence).indexOf(folded(word));
  return at < 0 || folded(sentence).length !== sentence.length ? sentence
    : `${sentence.slice(0, at)}**${sentence.slice(at, at + word.length)}**${sentence.slice(at + word.length)}`;
};

function structureOf(lines) {
  const units = E.sentenceUnits(lines);
  const count = units.length <= 3 ? units.length : Math.min(5, Math.max(3, Math.floor(units.length / 3)));
  const d = E.distill(lines, count);
  const mains = d.ideas.map((idea) => units.findIndex((u) => sameLines(u.lineIndices, idea.lineIndices))).filter((i) => i >= 0);
  const keyWords = d.prompts.map((p) => (hasGap(p) ? p.answer : null));
  const details = {};
  const loose = [];
  if (units.length > 1) {
    const { weights } = E.textRank(units);
    units.forEach((_, i) => {
      if (mains.includes(i)) return;
      const above = mains.filter((m) => m < i).pop();
      const closest = mains.length ? mains.reduce((a, b) => (weights[i][b] > weights[i][a] ? b : a)) : undefined;
      if (above !== undefined && (i === above + 1 || weights[i][above] > 0)) (details[above] ||= []).push(i);
      else if (closest !== undefined && weights[i][closest] > 0) (details[closest] ||= []).push(i);
      else loose.push(i);
    });
  }
  return { units, mains, keyWords, details, loose };
}

// ---------- the tools' answers ----------
function outline(doc, messages = []) {
  const lines = linesOf(doc);
  const made = E.vocabularyPairs(lines) ? null : outlineText(doc.text, doc.title, messages.length ? requestIn(messages).topic : []);
  if (made) return `SMART OUTLINE — ${doc.title}\n\n${made}`;
  const st = structureOf(lines);
  const topic = E.topic(lines);
  const head = `SMART OUTLINE — ${doc.title}\n\nTopic: ${topic === "your notes" ? doc.title : topic}`;
  if (st.units.length < 2) return `${head}\n\n1. ${st.units[0]?.text || doc.text.trim()}\n\nRecall check: say this idea in your own words without looking.`;
  const sections = st.mains.map((unit, i) => `${i + 1}. ${bolded(st.keyWords[i], st.units[unit].text)}`
    + (st.details[unit] || []).slice(0, 3).map((d) => `\n   • ${st.units[d].text}`).join("")).join("\n\n");
  const words = st.keyWords.filter(Boolean);
  return `${head}\n\n${sections}`
    + (st.loose.length ? `\n\nAlso in your notes\n${st.loose.slice(0, 3).map((i) => `   • ${st.units[i].text}`).join("\n")}` : "")
    + (words.length ? `\n\nKey words: ${words.join(" · ")}` : "")
    + `\n\nRecall check: cover this outline and say the ${st.mains.length} main points out loud. Then tap **Quiz me**.`;
}

const numbered = (list, gap = "\n") => list.map((t, i) => `${i + 1}. ${t}`).join(gap);

/** What a summary holds: one sentence from each part of a long page, or its four ideas */
const mattersOn = (doc) => (E.vocabularyPairs(linesOf(doc)) ? null : essentials(doc.text, 6)) || topicsFrom(doc.text, doc.title, 4).map((t) => t.keyPoint);
const summary = (doc) => `ESSENTIAL SUMMARY — ${doc.title}\n\n${numbered(mattersOn(doc))}\n\nMemory check: which two ideas are easiest to confuse, and how are they different?`;

/** The cards the messages ask for: how they should ask, how many, what about, and only new ones for "more". */
function cardsWanted(doc, messages) {
  const { count, more, topic } = requestIn(messages);
  const style = styleSaid(messages);
  if (!more) return cardsAbout(cardsFrom(doc, style, topic.length ? ALL_CARDS : count), topic).slice(0, count || MAX_CARDS);
  const had = new Set(cardsShown(messages));
  return cardsAbout(cardsFrom(doc, style, ALL_CARDS), topic).filter((c) => !had.has(questionKey(c.question))).slice(0, count || (termCount(doc) ? MAX_CARDS : 6));
}
/** The cards a long page still has after these; only a page of terms or dates knows how many. */
function cardsLeft(doc, messages, made) {
  if (!isWhole(made) || requestIn(messages).topic.length || !termCount(doc)) return 0;
  const had = new Set([...cardsShown(messages), ...made.map((c) => questionKey(c.question))]);
  return cardsFrom(doc, null, ALL_CARDS).filter((c) => !had.has(questionKey(c.question))).length;
}
const questionKey = (q) => q.replace(/^Fill the gap: /, "").toLowerCase().trim();
/** The questions of the cards made in this conversation */
const cardsShown = (messages) => messages.filter((m) => !m.me && m.text.startsWith("FLASHCARDS")).flatMap((m) => [...m.text.matchAll(/^Q: (.+)$/gm)].map((q) => questionKey(q[1])));
const flashcards = (doc, cards) => `FLASHCARDS — ${doc.title}\n\n${cards.map((c, i) => `CARD ${i + 1}\nQ: ${c.shown.q}\nA: ${c.shown.a}`).join("\n\n")}`;
const NO_CARDS = "There’s too little on this page to make cards from. A few full sentences are enough, or lines like **1920: land reform**.";
const NO_MORE_CARDS = "That’s every card this page has: each idea in it has one already. Open more notes with **+**, and I’ll go on with those.";

const keyTerms = (doc) => `KEY TERMS — ${doc.title}\n\n${topicsFrom(doc.text, doc.title, 8).map((t, i) => `${i + 1}. ${t.title}\n   ${t.keyPoint}`).join("\n\n")}\n\nRecall move: hide the definitions and explain each term aloud.`;

function practiceExam(doc) {
  const lines = linesOf(doc);
  const d = E.distill(lines, 3);
  const core = d.ideas.map((idea, i) => [idea, d.prompts[i]]);
  const wide = E.distill(lines, 4);
  const next = wide.ideas.map((idea, i) => [idea, wide.prompts[i]]).filter(([idea]) => !core.some(([c]) => sameLines(c.lineIndices, idea.lineIndices)));
  const gaps = [...core, ...next].filter(([, p]) => hasGap(p));
  if (core.length !== 3 || gaps.length < 3) return topicExam(doc);
  const short = gaps.slice(0, 4);
  const shortQuestions = short.map(([, p], i) => `${i + 1}. Fill the gap, then explain the idea in one sentence of your own:\n   ${p.question} [2 points]`).join("\n\n");
  const pairs = [[core[0], core[1]], [core[1], core[2]]];
  const examples = E.strongestNeighbours(lines, core.map(([idea]) => idea));
  const extended = pairs.map(([a, b], i) => `${short.length + i + 1}. Explain how these two ideas fit together, and give one example:\n   • ${a[0].sentence}\n   • ${b[0].sentence} [6 points]`).join("\n\n");
  const guide = [
    ...short.map(([idea, p], i) => `${i + 1}. ${p.answer} — full idea: ${idea.sentence}`),
    ...pairs.map(([a, b], i) => {
      const example = examples[a[0].id] || examples[b[0].id];
      return `${short.length + i + 1}. Both ideas stated correctly (2 + 2), a real link between them (1), an example (1).${example ? ` Credit an example like: ${example}` : ""}`;
    }),
  ].join("\n\n");
  return `PRACTICE EXAM — ${doc.title}\n\nTopic: ${d.topic}\nTime: 20 minutes · Total: ${short.length * 2 + pairs.length * 6} points\nComplete this without notes.\n\nSECTION A — SHORT ANSWER\n${shortQuestions}\n\nSECTION B — EXTENDED RESPONSE\n${extended}\n\nSTOP HERE BEFORE CHECKING\n\nMARKING GUIDE\n${guide}`;
}
function topicExam(doc) {
  const topics = topicsFrom(doc.text, doc.title, 6);
  const short = topics.slice(0, 4);
  const extended = topics.slice(4, 6);
  return `PRACTICE EXAM — ${doc.title}\n\nTime: 25 minutes · Total: ${short.length * 2 + extended.length * 6} points\nComplete this without notes.\n\nSECTION A — SHORT ANSWER\n${short.map((t, i) => `${i + 1}. ${t.recallQuestion} [2 points]`).join("\n\n")}\n\nSECTION B — EXTENDED RESPONSE\n${extended.map((t, i) => `${short.length + i + 1}. Explain this idea and connect it to two others from the source: ${t.keyPoint} [6 points]`).join("\n")}\n\nSTOP HERE BEFORE CHECKING\n\nMARKING GUIDE\n${[...short, ...extended].map((t, i) => `${i + 1}. Core evidence: ${t.keyPoint}`).join("\n\n")}`;
}

function examPlan(subject = "") {
  const exam = upcomingTests().find((t) => !subject || t.subject === subject);
  if (!exam && subject) return noTest(` in ${subject}`);
  if (!exam) return `I can build an exam plan as soon as you add an exam date in Calendar. Until then, begin with: ${priority()}`;
  const days = Math.max(0, D.daysBetween(D.today(), exam.date));
  const related = openTasks().filter((t) => exam.subject && t.subject === exam.subject).slice(0, 4);
  const tasks = related.length ? numbered(related.map((t) => `${t.title} — ${t.minutes || 25} min`))
    : "1. Review the topic map.\n2. Retrieve the main ideas without notes.\n3. Complete a short practice test.";
  return `EXAM PLAN — ${exam.title}\n\nTime remaining: ${days === 0 ? "today" : `${days} day${s1(days)}`}\n\n${tasks}\n\nFinal check: review due cards, then test yourself without reopening the material.`;
}

const isLate = (t) => `${t.due}T${t.time || "18:00"}` < `${D.today()}T${D.minutesToClock(D.nowMinutes())}`;
function priority() {
  const task = openTasks()[0];
  if (task) {
    return `YOUR NEXT MOVE\n\n${task.title} — ${task.minutes || 25} minutes\n\nWhy: ${isLate(task) ? "It is overdue." : "It is the strongest combination of urgency and priority."} Start only the first useful part; you do not need to finish everything in one session.`;
  }
  const n = dueCount();
  if (n) return `YOUR NEXT MOVE\n\nReview ${n} due recall card${s1(n)}.\n\nWhy: spaced retrieval now will protect ideas that are becoming harder to recall.`;
  return "Your plan is clear right now. Add one real task or choose a material, then I can turn it into a focused next move.";
}

function weakSpots() {
  const signals = D.store.get("session.teachBacks", []).filter((a) => a.score < 75).sort((a, b) => a.score - b.score).slice(0, 2)
    .map((a) => `${a.topic} — your Teach Back score was ${a.score}%. Rebuild ${(a.missing?.[0] || "the missing connection").toLowerCase()}.`);
  const n = dueCount();
  if (!signals.length && n) signals.push(`${n} recall card${s1(n, " is", "s are")} due. Start there to find what no longer comes back easily.`);
  if (!signals.length) return "WEAK-SPOT CHECK\n\nI do not have enough learning evidence yet. Review a few cards, record one mistake, or set confidence on a concept; then I can identify a real pattern instead of guessing.";
  return `YOUR CURRENT WEAK SPOTS\n\n${numbered(signals.slice(0, 5), "\n\n")}\n\nBest next action: work on item 1 for ten focused minutes, then explain it without notes.`;
}

function explanation(doc) {
  const ideas = ideasOn(doc, 3);
  if (!ideas.length) return `SIMPLE EXPLANATION — ${doc.title}\n\nThis material is too short for me to find its main ideas. Add a page of notes or a longer text, then ask again.`;
  const topic = E.topic(linesOf(doc)), used = new Set();
  const isFresh = (concept) => concept && !used.has(concept) && used.add(concept);
  const body = ideas.map((idea, i) => {
    const knows = isFresh(idea.concept), example = idea.example || (knows ? idea.concept.example : null);
    return `${i + 1}. ${idea.text}${knows ? `\n   In simple words: ${idea.concept.simple}` : ""}${example ? `\n   For example: ${example}` : ""}`;
  }).join("\n\n");
  const [first] = ideas;
  const gap = E.distill(linesOf(doc), 3).prompts.find(hasGap);
  const check = first.term ? `What does “${first.term}” mean? Say it without looking.` : gap ? `Fill the gap: ${gap.question}` : "What is the central idea, in one sentence?";
  const about = topic === "your notes" ? "" : `Topic: ${topic}. `;
  return `SIMPLE EXPLANATION — ${doc.title}\n\n${about}If you only remember ${ideas.length === 1 ? "one thing, make it this" : `${ideas.length === 2 ? "two" : "three"} things, make it these`}:\n\n${body}\n\nCheck yourself: ${check}`;
}

const MISSING = "Choose a material from your SESSION library, or add your own files or photos first. I will use only that material for this study tool.";

// several notes on the same subject are read together
function combined(docs) {
  const [first] = docs;
  if (!first) return null;
  const same = first.subject ? docs.filter((d) => d.subject === first.subject) : docs;
  if (same.length < 2) return first;
  return { id: null, subject: first.subject, title: `${first.subject || "Selected"} library · ${same.length} files`, text: same.map((d) => `SOURCE: ${d.title}\n${d.text}`).join("\n\n").slice(0, 18000), stored: true };
}

// ---------- questions, in the order the Coach looks (CoachReplies in the app) ----------
const openFiles = (attachment) => (attachment ? (attachment.parts?.length ? attachment.parts : [attachment]) : []);
const asSource = (isOpen) => (d) => ({ id: d.id, name: d.title, subject: d.subject || "", text: d.text, isOpen });
/** Everything an answer can come from: the open files first, then the library. */
function sourcesWith(attachment) {
  const open = openFiles(attachment), ids = new Set(open.map((d) => d.id));
  return [...open.map(asSource(true)), ...documents().filter((d) => !ids.has(d.id)).map(asSource(false))];
}

function questionReply(question, isExplaining, earlier, attachment) {
  const flat = flatOf(question);
  const open = openFiles(attachment);
  const sources = sourcesWith(attachment);
  if (isExplaining && wantsWholePage(question, earlier)) return attachment ? explanation(attachment) : MISSING;
  const exact = mathsAnswer(question) ?? plans(question);
  if (exact) return exact;
  if (hasWords(OVERVIEW, flat) && !hasOwnContent(question, WHOLE)) return overview(open);
  const help = isExplaining ? null : studyHelp(question);
  if (help?.kind === "learn") return !open.length && hasWords(["first", "next", "eloszor"], flat) ? priority() : learnThis(open);
  if (help?.kind === "onTest") return onTheTest(open);
  // "no", "ok", "got it", "nice": nothing is asked
  if (DECLINING.has(flat.trim())) return "No problem. Ask me the next thing whenever you like.";
  const isNod = flat.length < 40 && !question.includes("?") && kindOf(flat) === "general" && hasWords(ACKNOWLEDGING, flat) && !hasOwnContent(question, ACKNOWLEDGING.flatMap((w) => w.split(" ")));
  if (isNod) return open.length ? "Good. Want to make sure it sticks? Tap **Quiz me**." : "Good. Ask me the next thing whenever you like.";
  const answer = brainAnswer(question, earlier, sources);
  // advice ends with where to begin right now
  if (answer) return help?.kind === "advice" && (attachment || testSoon()) ? `${answer}\n\n${nudge(attachment)}` : answer;
  if (hasWords(PLANNING, flat) && !hasOwnContent(question, PLANNING_WORDS)) return priority();
  if (!hasOwnContent(question)) {
    const whole = fromWholePage(kindOf(flat), open, sources, earlier);
    if (whole) return whole;
  }
  return honest(question, earlier, sources, OPEN_QUESTIONS);
}
// the web has no Apple Intelligence: say where open questions are answered
const OPEN_QUESTIONS = "For open questions on any topic, use SESSION on a device with Apple Intelligence and I’ll answer them in full, still on that device.";
const ACKNOWLEDGING = ["ok", "okay", "oke", "got it", "get it", "i see", "cool", "great", "nice", "perfect", "awesome", "makes sense", "lol", "haha", "hehe", "ertem", "vilagos", "szuper", "rendben", "jo", "yes", "yeah", "yep", "sure", "igen", "persze"];
const DECLINING = new Set(["no", "nope", "no thanks", "no thank you", "not now", "nem", "nem kosz", "nem koszi", "most nem"]);

// the student's own calendar
const TESTS = "test tests exam exams dolgozat dolgozatom dolgozatok doga dogam vizsga vizsgam vizsgak temazaro".split(" ");
const HOMEWORK = "homework task tasks deadline deadlines due todo assignment assignments hazi hazim lecke leckem feladat feladatom feladataim hatarido hataridok".split(" ");
const CARDS = "cards card reviews kartya kartyak kartyam".split(" ");
const LESSONS = "lesson lessons class classes timetable ora oram oraim orarend orarendem".split(" ");
// "what is a deadline?" isn't about the student's own one
const OWN = "my i we our next upcoming today tomorrow tonight due week mikor kovetkezo holnap ma heten nekem van lesz dolgozatom dogam vizsgam hazim leckem feladatom feladataim oram oraim orarendem kartyam".split(" ");
const DAYS = "monday tuesday wednesday thursday friday saturday sunday".split(" ");
const OTHER_PLAN_WORDS = "coming soon back open left waiting first school date dates subject".split(" ");

const plain = (name) => coachWords(name).map((w) => w.plain);
const subjectIn = (flat) => D.allSubjects().map((s) => s.name).find((name) => hasWords([plain(name).join(" ")], flat)) || "";
const noTest = (about) => `There’s no test${about} in your Calendar. Add its date there, and I’ll count down to it and plan your revision.`;

/** "tomorrow", "on Friday" (0 is Sunday) */
function dayIn(flat) {
  const today = D.toDate(D.today()).getDay();
  const asked = DAYS.findIndex((d) => hasWords([d], flat));
  if (asked >= 0) return { weekday: (asked + 1) % 7, name: `on ${DAYS[asked][0].toUpperCase()}${DAYS[asked].slice(1)}` };
  if (hasWords(["tomorrow", "holnap"], flat)) return { weekday: (today + 1) % 7, name: "tomorrow" };
  return hasWords(["today", "tonight", "ma"], flat) ? { weekday: today, name: "today" } : null;
}

function plans(question) {
  const flat = flatOf(question);
  const has = (list) => hasWords(list, flat);
  // "how do I study for a test?" wants advice, not the date
  if (!has(OWN) || has(["how do", "how can", "how should", "how to", "hogyan", "hogy"])) return null;
  const subject = subjectIn(flat);
  // "do I have physics on Monday?" is about lessons too
  const day = dayIn(flat);
  if (!has([...TESTS, ...HOMEWORK, ...CARDS, ...LESSONS]) && !(subject && day)) return null;
  if (hasOwnContent(question, [...TESTS, ...HOMEWORK, ...CARDS, ...LESSONS, ...OWN, ...DAYS, ...OTHER_PLAN_WORDS, ...plain(subject)])) return null;
  const about = subject ? ` in ${subject}` : "";
  const isAsked = (x) => !subject || x.subject === subject;
  const label = (x) => (x.subject && !subject ? ` (${x.subject})` : "");

  if (has(TESTS)) {
    const [next, ...later] = upcomingTests().filter(isAsked);
    if (!next) return noTest(about);
    return `Your next test${about} is **${next.title}**${label(next)}, ${whenIs(next.date)}.`
      + (later.length ? `\n\nAfter that:\n${later.slice(0, 3).map((t) => `- **${t.title}**${label(t)}, ${whenIs(t.date)}`).join("\n")}` : "") + "\n\nWant a revision plan for it?";
  }
  if (has(CARDS)) {
    const n = D.dueCards().filter(isAsked).length;
    return n ? `**${n} card${s1(n, " is", "s are")}** back today${about}. They’re waiting in Review.` : `No cards${about} are back today. Each one returns when you’re about to forget it.`;
  }
  if (has(HOMEWORK)) {
    const all = openTasks().filter(isAsked);
    const open = all.filter((t) => !day || (t.due >= D.today() && t.due < D.dayString(7) && D.toDate(t.due).getDay() === day.weekday));
    if (!open.length) return day && all.length ? `Nothing${about} is due ${day.name}. You have ${all.length} open task${s1(all.length)} for other days.` : `Nothing is waiting${about}: you have no open tasks.`;
    return `You have ${open.length} open task${s1(open.length)}${about}${day ? ` for ${day.name.replace("on ", "")}` : ""}:\n\n${open.slice(0, 5).map((t) => `- **${t.title}**${label(t)}, ${isLate(t) ? "overdue" : `due ${whenIs(t.due)}`}, ${t.minutes || 25} min`).join("\n")}\n\nStart with **${open[0].title}**.`;
  }
  const all = D.timetable.all();
  if (!all.length) return "Your timetable is empty. Add your lessons in Calendar, and I’ll know what’s next.";
  const { weekday, name } = day || { weekday: D.toDate(D.today()).getDay(), name: "today" };
  const lessons = all.filter((c) => isAsked(c) && Number(c.day) === weekday).sort((a, b) => a.start - b.start);
  if (!lessons.length) return `You have no lessons${about} ${name}.`;
  return `Your lessons${about} ${name}:\n\n${lessons.map((c) => `- ${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)} **${c.subject || "Lesson"}**${c.room ? `, ${c.room}` : ""}`).join("\n")}`;
}

// what to do next
const PLANNING = ["task", "tasks", "deadline", "deadlines", "today", "plan", "my exam", "what next", "study next", "ma", "terv"];
const PLANNING_WORDS = [...[...PLANNING, ...TESTS, ...HOMEWORK].flatMap((w) => w.split(" ")), "next", "should", "day", "week"];
/** "plan my week": SESSION has a page for that, so it opens instead of an answer */
const WEEK_PLANS = ["plan my week", "plan the week", "plan this week", "plan next week", "plan out my week", "week plan", "weekly plan", "organise my week", "organize my week", "schedule my week",
  "heti terv", "heti tervet", "heti tervem", "tervezd meg a hetem", "tervezd meg a hetemet", "tervezzuk meg a hetem", "tervezzuk meg a hetemet"];
export function wantsWeekPlan(text) {
  const flat = flatOf(text);
  return hasWords(WEEK_PLANS, flat) && !hasWords(["what is", "what are"], flat) && !hasOwnContent(text, [...WEEK_PLANS.flatMap((w) => w.split(" ")), "open"]);
}
export const WEEK_PLAN_OPENS = "Here’s **Plan my week**. It takes your tests, homework and cards and spreads them over the next seven days. Choose how long a day can be, untick what you don’t want, and add the rest to Today’s Plan.";

// the open notes as a whole
const OVERVIEW = ["this about", "these about", "it about", "they about", "notes about", "page about", "file about", "files about", "text about", "document about", "slides about",
  "main idea", "main ideas", "main point", "main points", "most important", "important here", "big picture", "in here", "gist",
  "mirol szol", "mirol szolnak", "a lenyeg", "a lenyege", "legfontosabb", "fo gondolat", "mi van benne"];
const WHOLE = ["everything", "all", "whole", "note", "notes", "page", "pages", "file", "files", "text", "document", "material", "slides",
  "mindent", "jegyzet", "jegyzetet", "jegyzetem", "jegyzetemet", "jegyzeteket", "egeszet", "oldalt",
  "ebben", "ebbol", "szoveg", "szoveget", "szovegben", "szovegbol", "anyag", "anyagot", "anyagban", "anyagbol", "tananyag", "tananyagot", "tananyagban", "tananyagbol", "jegyzetben", "jegyzetbol", "lecke", "leckeben", "fajl", "fajlban", "dokumentum", "dokumentumban", "oldal", "oldalon", "tetel", "tetelben"];

/** "Explain these notes", or "explain this" with nothing said before */
function wantsWholePage(question, earlier) {
  if (hasOwnContent(question, [...WHOLE, "explain", "simply"])) return false;
  return coachWords(question).some((w) => WHOLE.includes(w.plain)) || !earlier.some((t) => t.me && hasOwnContent(t.text));
}

/** The main ideas as they're shown in an answer */
const pointsOf = (doc, count) => ideasOn(doc, count).map((i) => i.text);
const ideasOf = (doc, count) => E.distill(linesOf(doc), count);
/** "Help me learn this": what to do with the open page, and in what order */
function learnThis(open) {
  const [doc] = open;
  if (!doc) return "Open the page you want to learn with **+** first. Then I’ll show you what matters most in it, and what to do with it.";
  const points = pointsOf(doc, 4);
  if (!points.length) return `*${doc.title}* is too short for me to find its main ideas. Add a page of notes or a longer text, then ask again.`;
  return `Here’s how to learn **${doc.title}** in about ten minutes.\n\n1. Read what matters most, slowly:\n${points.map((p) => `   • ${p}`).join("\n")}\n2. Cover it, and say each one in your own words.\n3. Tap **Flashcards**. I’ll bring every card back just before you’d forget it.\n4. Tap **Quiz me** and see what stuck.\n\nBegin with the first one only. The rest goes easier once you’ve started.`;
}
/** "What will be on the test?" */
function onTheTest(open) {
  const [doc] = open, test = testSoon();
  const when = test ? `Your **${test.title}** is ${whenIs(test.date)}. ` : "";
  if (!doc) return `${when}I can’t know what your teacher will ask, but I can show you what matters most in your notes. Open them with **+**.`;
  const points = pointsOf(doc, 5);
  if (!points.length) return learnThis(open);
  return `${when}I can’t know what your teacher will ask, but these stand out in **${doc.title}**, so be ready for them:\n\n${numbered(points)}\n\nWant to see if you are? Tap **Quiz me**.`;
}
/** "What is this about?" */
function overview(open) {
  const [first] = open;
  if (!first) return "You have no notes open. Open some with **+**, and I’ll tell you what they’re about and what matters most in them.";
  const end = "Ask me about any of it, or tap **Quiz me**.";
  if (open.length > 1) {
    return `You have ${open.length} files open. The most important idea in each:\n\n${open.map((f) => `- **${f.title}:** ${pointsOf(f, 1)[0] || "too short to say"}`).join("\n")}\n\n${end}`;
  }
  const topic = E.topic(linesOf(first)), points = pointsOf(first, 3);
  if (!points.length) return `*${first.title}* is too short for me to find its main ideas. Add a page of notes or a longer text, then ask again.`;
  const hasTopic = topic !== "your notes" && flatOf(topic) !== flatOf(first.title);
  return `${hasTopic ? `*${first.title}* is about **${topic}**. What matters most in it:` : `What matters most in **${first.title}**:`}\n\n${numbered(points)}\n\n${end}`;
}

const topicsOf = (open, count) => topicsIn(open.map(asSource(true)), count);
/** "Give me an example", "simpler", "tell me more" about nothing but the notes */
function fromWholePage(kind, open, sources, earlier) {
  const said = earlier.filter((t) => !t.me).map((t) => t.text).join("\n").replaceAll("**", "");
  const example = kind === "example" ? exampleFrom(sources, said) : null;
  if (example) return `Here’s an example from *${example.name}*:\n\n“${example.example}”\n\nIt shows this idea: “${example.idea}”`;
  for (const file of open) {
    if (kind === "example") {
      const known = ideasOn(file, 3).find((i) => i.concept && !said.includes(i.concept.example));
      if (known) return `*${file.title}* gives no example of its own, so here’s one from me:\n\n${known.concept.example}\n\nIt shows this idea: “${known.text}”`;
    } else if (kind === "simpler") {
      const [idea] = ideasOn(file, 1);
      // asked again: the three ideas one by one, with an example each
      if (idea && said.includes(idea.text.replaceAll("**", ""))) return explanation(file);
      if (idea) return `The shortest version of *${file.title}*:\n\n“${idea.text}”${idea.concept ? `\n\n**In simple words:** ${idea.concept.simple}` : ""}\n\nIf you remember one thing from it, make it this. Still unclear? Say **simpler**, or write the word you’re stuck on.`;
    } else if (kind === "more") {
      const left = ideasOf(file, 12).ideas.map((i) => i.sentence).filter((t) => !said.includes(t)).slice(0, 3);
      if (left.length) return `There’s more in *${file.title}*:\n\n${left.map((t) => `• ${t}`).join("\n")}\n\nAsk me about any of it, or tap **Quiz me**.`;
    } else return null;
  }
  if (kind === "example" && open.length) {
    const names = topicsOf(open, 3);
    return `There’s no example on this page: it only says what things are.${names.length ? ` Ask me about one of them, like ${names.map((n) => `**${n}**`).join(", ").replace(/, (?=[^,]*$)/, " or ")},` : " Ask me about any of it,"} or tap **Quiz me** and learn it that way.`;
  }
  return kind === "more" && open.length ? "That’s everything that matters in the open notes. Want to check you’ve got it? Tap **Quiz me**." : null;
}

function offlineReply(prompt, attachment, tool, messages, cards = null) {
  const question = messages.filter((m) => m.me).pop()?.text ?? prompt;
  let selected = tool;
  // "make it simpler" after an outline or a summary: the three ideas that matter
  if (["outline", "summary", "keyTerms"].includes(selected) && question !== TOOLS[selected].prompt && !inferTool(question) && kindOf(flatOf(question)) === "simpler") {
    if (attachment) return explanation(attachment);
    selected = "summary";
  }
  const MAKERS = { outline, summary, flashcards, keyTerms, practiceExam };
  if (MAKERS[selected]) {
    const primary = attachment || combined(relevantDocuments(prompt, attachment));
    if (!primary) return MISSING;
    if (selected === "flashcards" && !cards) cards = cardsWanted(primary, messages);
    if (cards && !cards.length) return cardsShown(messages).length ? NO_MORE_CARDS : NO_CARDS;
    const text = selected === "outline" ? outline(primary, messages) : MAKERS[selected](primary, cards);
    const hide = ["do not show the answer", "don't show the answer", "hide the answer", "without answer", "questions only", "not show answers", "answers later"].some((p) => prompt.toLowerCase().includes(p));
    const at = text.indexOf("\n\nMARKING GUIDE");
    return hide && at > 0 ? `${text.slice(0, at)}\n\nAnswers are hidden for now. Ask me to reveal and mark them when you finish.` : text;
  }
  if (selected === "examPlan") return examPlan(subjectIn(flatOf(question)));
  if (selected === "weakSpots") return weakSpots();
  if (selected === "prioritize") return priority();
  const last = messages[messages.length - 1];
  return questionReply(question, selected === "explain", last?.me && last.text === question ? messages.slice(0, -1) : messages, attachment);
}

// ---------- what it makes on the way ----------
const subjectFor = (doc, chosen) => doc.subject || chosen || D.allSubjects()[0].name;

function saveFlashcards(doc, subject, made, shown = []) {
  const key = questionKey;
  // the same page's cards of the other kind go, if they weren't answered yet
  const whole = isWhole(made);
  const other = new Set([...cardsFrom(doc, whole ? "gap" : "whole").map((c) => key(c.question)), ...shown.filter((q) => q.includes(BLANK) === whole)]);
  made.forEach((c) => other.delete(key(c.question)));
  // the way these were asked before
  if (whole) made.forEach((c) => other.add(key(`Explain “${c.question}” in your own words.`)));
  const inSubject = (c) => (c.subject || "") === subject;
  // the same question with a better answer
  const answers = new Map(made.map((c) => [key(c.question), c.answer]).reverse());
  const isOld = (c) => other.has(key(c.question)) || (answers.has(key(c.question)) && answers.get(key(c.question)) !== c.answer);
  const before = D.cards.all();
  const items = before.filter((c) => !(inSubject(c) && !c.reviewCount && !c.interval && !c.autopilot && isOld(c)));
  const seen = new Set(items.filter(inSubject).map((c) => key(c.question)));
  let added = 0;
  for (const { question, answer, context } of made) {
    if (seen.has(key(question))) continue;
    seen.add(key(question));
    items.push({ id: D.uid(), question, answer, context, topic: doc.title, subject, due: D.today(), interval: 0 });
    added += 1;
  }
  D.cards.save(items);
  return { added, replaced: before.length - (items.length - added), whole };
}
const moreCards = (left) => (left ? ` ${left} more ${s1(left, "is", "are")} on this page: say **more cards**.` : "");
function cardsNote({ added, replaced, whole }, to) {
  if (!added) return `Those cards are already in ${to}. They’re waiting in Review.`;
  return `Saved ${added} new card${s1(added)} to ${to}. They’re in Review now${whole ? ", and ask for the whole answer" : ""}.${replaced ? ` They took the place of the ${replaced} from before.` : ""}`;
}

function cardsWait(subject) {
  const own = (c) => (c.subject || "") === subject;
  if (!D.cards.all().some(own)) return `There are no ${subject} cards yet. Open a page with **+** and say **make cards**: they go straight into Review.${D.cards.all().length ? " The cards of your other subjects are in **Review**, on Home." : ""}`;
  const n = D.dueCards().filter(own).length;
  return n ? `They’re in Review already: **${n} card${s1(n)}** from ${subject} ${s1(n, "is", "are")} waiting there. Tap **Review them now** to start.`
    : `Your ${subject} cards are in Review, and none of them is due today. Tap **Review them now** to go through them anyway.`;
}
/** An answer the cards can be started from */
export const quizTopic = (prompt) => requestIn([{ me: true, text: prompt }]).topic;
export const offersReview = (text) => text.startsWith("FLASHCARDS") || text.includes("**Review them now**");

// messages: [{me, text}], the last one is the question. Gives back the answer's text.
export function coachReply(messages, { attachment = null, tool = null, subject = "" } = {}) {
  const prompt = messages.filter((m) => m.me).pop()?.text || "";
  const talk = tool ? null : smallTalk(prompt);
  if (talk) return smallTalkReply(talk, attachment);
  const effective = effectivePrompt(messages);
  const resolved = resolvedTool(messages, tool);
  if (!resolved && requestIn(messages).toReview) return cardsWait(attachment?.subject || subject);
  const sources = relevantDocuments(effective, attachment);
  const made = [];
  let cards = null;
  if (resolved === "flashcards" && sources[0]) {
    const page = attachment || combined(sources);
    cards = cardsWanted(page, messages);
    const to = subjectFor(sources[0], subject), { count } = requestIn(messages);
    if (cards.length) made.push(cardsNote(saveFlashcards(sources[0], to, cards, cardsShown(messages)), to) + (count > cards.length ? ` That’s as many as this page has.` : "") + moreCards(cardsLeft(page, messages, cards)));
  }
  const answer = offlineReply(effective, attachment, resolved, messages, cards);
  if (resolved === "practiceExam" && answer.startsWith("PRACTICE EXAM") && sources[0]) {
    const to = subjectFor(sources[0], subject);
    D.store.set("session.exams", [{ id: D.uid(), subject: to, title: `Practice Test — ${sources[0].title}`, source: sources[0].title, content: answer, created: new Date().toISOString() }, ...D.store.get("session.exams", [])].slice(0, 60));
    made.push(`Saved to ${to} → Practice Tests for quick access.`);
  }
  if (resolved === "outline" && answer.startsWith("SMART OUTLINE") && sources[0]) {
    const to = subjectFor(sources[0], subject);
    D.library.add({ id: D.uid(), title: `Smart Outline ${sources[0].title}`, subject: to, text: answer, created: D.today(), file: true });
    made.push(`Saved to ${to} → Materials as a reusable Smart Outline.`);
  }
  return made.length ? `${answer}\n\nCREATED IN SESSION\n${made.join("\n")}` : answer;
}

// ---------- quiz, one question at a time ----------
const SKIPS = new Set(["skip", "pass", "next", "idk", "i dont know", "i don t know", "dont know", "no idea", "nem tudom"]);
export const isAgain = (text) => ["again", "another round", "one more", "more questions", "new round", "meg egyszer", "ujra"].some((p) => E.normalized(text).includes(p));

/** "This is called _____." only makes sense after the sentence before it. */
function inContext(question, sentence, answer, sentences) {
  const before = sentences[sentences.indexOf(sentence) - 1];
  if (!before || !LEANS.has(coachWords(sentence)[0]?.plain) || flatOf(before).includes(flatOf(answer))) return question;
  return `${before} ${question}`;
}
/** `topic`: words the questions should be about ("quiz me on friction"); those come first */
export function makeQuiz(doc, asked = new Set(), count = 5, topic = []) {
  const lines = linesOf(doc);
  const sentences = E.sentenceUnits(lines).map((u) => u.text);
  const gaps = (size) => {
    const d = E.distill(lines, size);
    return d.ideas.map((idea, i) => [idea, d.prompts[i]]).filter(([, p]) => hasGap(p))
      .map(([idea, p]) => ({ prompt: inContext(p.question, idea.sentence, p.answer, sentences), answer: p.answer, sentence: idea.sentence, isGap: true, language: p.language }));
  };
  const core = gaps(3);
  const all = [...core, ...gaps(asked.size || topic.length ? count * 3 : count + 1).filter((q) => !core.some((c) => c.sentence === q.sentence))];
  let questions = [...all.filter((q) => !asked.has(q.prompt)), ...all.filter((q) => asked.has(q.prompt))];
  if (topic.length) {
    const isAbout = (q) => coachWords(q.sentence).some((w) => topic.some((t) => sameStem(w.plain, t, true)));
    const about = questions.filter(isAbout);
    questions = about.length >= 3 ? about : [...about, ...questions.filter((q) => !isAbout(q))];
  }
  if (questions.length < 2) {
    questions = topicsFrom(doc.text, doc.title, count).map((t) => ({ prompt: t.recallQuestion.replace(/^Fill the gap: /, ""), answer: t.answer, sentence: t.keyPoint, isGap: t.recallQuestion.includes(BLANK) }));
  }
  return questions.length ? { source: doc.title, subject: doc.subject, questions: questions.slice(0, count), at: 0, correct: 0, missed: [] } : null;
}
const quizQuestion = (z) => { const q = z.questions[z.at]; return q ? `**Question ${z.at + 1} of ${z.questions.length}**\n${q.isGap ? `Fill the gap:\n${q.prompt}` : q.prompt}` : ""; };
export const quizOpening = (z) => `Let’s see what stuck from *${z.source}*. ${z.questions.length} questions, one at a time. Answer in a word or two, or type **skip**.\n\n${quizQuestion(z)}`;
export const quizDone = (z) => z.at >= z.questions.length;

function quizSummary(z) {
  const total = z.questions.length;
  let text = `**You got ${z.correct} of ${total}.**`;
  text += z.correct === total ? " Perfect — this page is yours." : z.correct >= Math.floor((total + 1) / 2) ? " Solid. Just the missed ones left." : " Good start — this is exactly what practice is for.";
  if (z.missed.length) {
    text += `\n\nTo look at again:\n${z.missed.map((q) => `• ${q.isGap ? q.answer : q.prompt}`).join("\n")}`;
    text += `\n\nI saved ${z.missed.length === 1 ? "this one" : `these ${z.missed.length}`} as review cards for tomorrow.`;
  }
  return `${text}\n\nSay **again** for a new round, or ask me anything about the notes.`;
}
function quizCheck(attempt, q) {
  if (q.isGap) return E.isCorrect(attempt, q.answer);
  const expected = new Set(E.contentLemmas(q.answer).map((w) => w.lemma));
  const given = new Set(E.contentLemmas(attempt).map((w) => w.lemma));
  return expected.size > 0 && [...expected].filter((l) => given.has(l)).length / expected.size >= 0.4;
}
// checks the answer, moves on, and gives back what the coach says
export function quizReply(z, attempt) {
  const q = z.questions[z.at];
  if (!q) return quizSummary(z);
  const typed = attempt.trim();
  const skipped = SKIPS.has(E.normalized(typed));
  let text;
  if (!skipped && quizCheck(typed, q)) {
    z.correct += 1;
    text = `✅ **Right!** “${bolded(q.answer, q.sentence)}”`;
  } else {
    z.missed.push(q);
    text = `${skipped ? "No problem." : "❌ Not quite."} ${q.isGap ? `It’s **${q.answer}**.` : "Here’s the answer:"}\n“${bolded(q.answer, q.sentence)}”`;
  }
  z.at += 1;
  return `${text}\n\n${quizDone(z) ? quizSummary(z) : quizQuestion(z)}`;
}
// missed questions come back tomorrow in spaced review
export function saveMissed(z, subject = "") {
  if (!z.missed.length) return;
  const items = D.cards.all();
  const to = z.subject || subject;
  const seen = new Set(items.map((c) => c.question.toLowerCase()));
  for (const q of z.missed) {
    if (seen.has(q.prompt.toLowerCase())) continue;
    seen.add(q.prompt.toLowerCase());
    items.push({ id: D.uid(), question: q.prompt.replace(/^Fill the gap: /, ""), answer: q.answer, context: q.sentence, topic: z.source, subject: to, due: D.dayString(1), interval: 1, ...(q.language ? { language: q.language } : {}) });
  }
  D.cards.save(items);
}

// ======================================================================
// An answer, laid out to be read (CoachAnswerParser in the app)
// ======================================================================
const KEEP = new Set(["SESSION", "AI", "PDF", "DNA", "UK", "USA", "EU"]);
function sentenceCase(text) {
  const joined = text.split(" ").map((w) => (KEEP.has(w) || (w.match(/\p{L}/gu) || []).length <= 1 ? w : w.toLowerCase())).join(" ");
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}
const lettersOf = (t) => (t.match(/\p{L}/gu) || []).join("");
const isCapitals = (t) => t === t.toUpperCase() && t !== t.toLowerCase();
function capitalsHeading(line) {
  const [head, ...tail] = line.split(" — ");
  const letters = lettersOf(head);
  if (letters.length < 4 || head.length > 60 || !isCapitals(letters)) return null;
  const rest = tail.join(" — ");
  const restLetters = lettersOf(rest);
  return { title: sentenceCase(head), subtitle: rest ? (!restLetters || isCapitals(restLetters) ? sentenceCase(rest) : rest) : null };
}
const stripped = (t) => t.trim().replace(/#+$/, "").replace(/\*\*|__(?!_)/g, "").replace(/:\s*$/, "").trim();

export function blocksOf(text) {
  const blocks = [];
  let paragraph = [];
  const flush = () => { if (paragraph.length) blocks.push({ type: "p", text: paragraph.join("\n") }); paragraph = []; };
  for (const raw of String(text).split(/\r?\n/)) {
    const indent = raw.match(/^[ \t]*/)[0].length;
    const line = raw.trim();
    let m;
    if (!line) { flush(); continue; }
    if (/^([-—]{3,}|\*{3})$/.test(line)) { flush(); blocks.push({ type: "rule" }); continue; }
    if ((m = line.match(/^#+\s*(.+)$/))) { flush(); blocks.push({ type: "h", text: stripped(m[1]) }); continue; }
    if (/^\*\*[^*]+\*\*:?$/.test(line) && stripped(line).length <= 60) { flush(); blocks.push({ type: "h", text: stripped(line) }); continue; }
    if ((m = capitalsHeading(line))) { flush(); blocks.push({ type: "h", text: m.title, sub: m.subtitle }); continue; }
    if ((m = line.match(/^[-*•–] (.+)$/))) { flush(); blocks.push({ type: "li", text: m[1].trim(), level: indent >= 2 ? 1 : 0 }); continue; }
    if ((m = line.match(/^(\d{1,3})[.)] (.+)$/))) { flush(); blocks.push({ type: "n", text: m[2].trim(), number: m[1] }); continue; }
    if ((m = line.match(/^([QA]):(.*)$/))) { flush(); blocks.push({ type: "qa", label: m[1], text: m[2].trim() }); continue; }
    if (indent >= 2 && !paragraph.length && ["li", "n", "d"].includes(blocks[blocks.length - 1]?.type)) { blocks.push({ type: "d", text: line }); continue; }
    paragraph.push(line);
  }
  flush();
  // everything after an answers heading goes behind a button
  const out = [];
  let hidden = null;
  const isAnswers = (t) => ["answer key", "answers", "answer", "marking guide", "mark scheme", "solutions", "solution"].some((w) => { const l = t.toLowerCase(); return l === w || l.startsWith(`${w} `) || l.startsWith(`${w}:`); });
  for (const b of blocks) {
    if (b.type === "h") {
      const l = b.text.toLowerCase();
      if (l.startsWith("stop here")) continue;
      if (l.startsWith("created in")) { if (hidden) out.push(hidden); hidden = null; out.push(b); continue; }
      if (!hidden && isAnswers(b.text)) { hidden = { type: "answers", text: b.text, blocks: [] }; continue; }
    }
    if (hidden) hidden.blocks.push(b); else out.push(b);
  }
  if (hidden?.blocks.length) out.push(hidden);
  return out;
}

const htmlSafe = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const inline = (t) => htmlSafe(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>");

function blockHtml(b, first) {
  switch (b.type) {
    case "h": return `<div class="ca-h ${first ? "first" : ""}" role="heading" aria-level="3">${inline(b.text)}${b.sub ? `<small>${inline(b.sub)}</small>` : ""}</div>`;
    case "li": return `<div class="ca-li l${b.level}"><i></i><span>${inline(b.text)}</span></div>`;
    case "n": return `<div class="ca-n"><em>${b.number}</em><span>${inline(b.text)}</span></div>`;
    case "d": return `<div class="ca-d">${inline(b.text)}</div>`;
    case "qa": return `<div class="ca-qa ${b.label.toLowerCase()}"><em>${b.label}</em><span>${inline(b.text)}</span></div>`;
    case "rule": return '<hr class="ca-rule">';
    case "answers": return `<div class="ca-ans"><button class="ca-show" type="button" data-answers="${htmlSafe(b.text.toLowerCase())}" aria-expanded="false">${EYE}<span>Show ${htmlSafe(b.text.toLowerCase())}</span></button>
      <p class="ca-try">Try them yourself first.</p><div class="ca-hidden" hidden>${b.blocks.map((x) => blockHtml(x, false)).join("")}</div></div>`;
    default: return `<p class="ca-p">${inline(b.text)}</p>`;
  }
}
export const answerHtml = (text) => blocksOf(text).map((b, i) => blockHtml(b, i === 0)).join("");

// as plain text, for Notes and for reading out loud
export function plainAnswer(text) {
  const lines = (b) => {
    switch (b.type) {
      case "h": return [b.sub ? `${b.text} — ${b.sub}` : b.text];
      case "li": return [`• ${b.text}`];
      case "n": return [`${b.number}. ${b.text}`];
      case "d": return [`   ${b.text}`];
      case "qa": return [`${b.label}: ${b.text}`];
      case "rule": return [];
      case "answers": return [b.text, ...b.blocks.flatMap(lines)];
      default: return [b.text];
    }
  };
  return blocksOf(text).flatMap(lines).map((l) => l.replace(/\*\*|`/g, "")).join("\n");
}
