// What the Study Coach says, without any screen: the app's offline coach
// (StudyCoachOfflineResponder, CoachNotes, CoachQuiz and CoachSmallTalk),
// so the web gives the same answers to the same questions.
import * as E from "./engine.js";
import * as D from "./data.js";
import { topicsFrom } from "./autopilot.js";
import { generateAnswer } from "./answers.js";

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
const flat = (t) => ` ${wordsOf(t).join(" ")} `;

export function inferTool(text) {
  const t = flat(text);
  const has = (list) => list.some((p) => t.includes(flat(p)));
  if (has(["practice exam", "practice examination", "mock exam", "mock paper", "mock test", "practice test", "sample exam", "create an exam", "make an exam",
    "build an exam", "generate an exam", "generate a practice test", "write me a test", "create a test", "make a test", "question paper", "practice worksheet",
    "exam from my", "exam from the"])) return "practiceExam";
  if (has(["exam", "test", "question paper", "worksheet"]) && has(["build", "create", "generate", "make", "prepare", "write"])) return "practiceExam";
  if (has(["exam plan", "plan for my exam", "revision plan", "revision schedule", "study schedule for"])) return "examPlan";
  if (has(["outline", "vazlat"])) return "outline";
  if (has(["summarize", "summarise", "summary", "key ideas", "essential ideas"])) return "summary";
  if (has(["flashcard", "flashcards", "memory card", "memory cards"])) return "flashcards";
  if (has(["key term", "key terms", "vocabulary", "definition", "definitions"])) return "keyTerms";
  if (has(["quiz", "quizzes", "test me", "ask me", "recall question", "recall questions", "kerdezz", "kikerdez", "kikerdeznel", "kikerdezel"])) return "quiz";
  if (has(["explain", "teach me", "simplify"])) return "explain";
  if (has(["weak spot", "weak spots", "weakest", "mistake", "mistakes", "struggling"])) return "weakSpots";
  if (has(["what next", "what should i study next", "what should i do next", "prioritize", "most useful"])) return "prioritize";
  return null;
}

// ---------- what it knows about the student ----------
export const SAVED_ANSWER = "Coach: ";
export const asDocument = (n) => ({ id: n.id, subject: n.subject || "", title: n.title, text: n.text || "", stored: true });
export const documents = () => D.library.all().filter((n) => (n.text || "").trim() && !String(n.title).startsWith(SAVED_ANSWER)).reverse().map(asDocument);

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
const STARTERS = ["and ", "also ", "another", "but ", "can you", "continue", "do the same", "could you", "give me", "harder", "how ", "make it", "more ", "simpler", "so ", "that", "then ", "these", "this", "what about", "why"];
const isFollowUp = (text) => { const t = text.toLowerCase().trim(); return STARTERS.some((s) => t === s.trim() || t.startsWith(s)); };
const HEADS = [["PRACTICE EXAM", "practiceExam"], ["SMART OUTLINE", "outline"], ["ESSENTIAL SUMMARY", "summary"], ["ACTIVE-RECALL QUIZ", "quiz"], ["FLASHCARDS", "flashcards"], ["KEY TERMS", "keyTerms"]];

function resolvedTool(messages, tool) {
  if (tool) return tool;
  const latest = messages.filter((m) => m.me).pop()?.text || "";
  const inferred = inferTool(latest);
  if (inferred || !isFollowUp(latest)) return inferred;
  for (const m of messages.slice(0, -1).reverse()) {
    if (m.me) continue;
    const text = m.text.trim().replace(/#/g, "").trim();
    const head = HEADS.find(([h]) => text.startsWith(h));
    if (head) return head[1];
  }
  return null;
}
function effectivePrompt(messages) {
  const mine = messages.filter((m) => m.me).map((m) => m.text.trim()).filter(Boolean);
  const latest = mine[mine.length - 1] || "";
  if (mine.length < 2 || !isFollowUp(latest)) return latest;
  return `Previous topic: ${mine[mine.length - 2].slice(-1200)}\nCurrent follow-up: ${latest.slice(0, 800)}`;
}

// ---------- the notes as main ideas with their details ----------
const linesOf = (doc) => doc.text.slice(0, 15000).split(/\r?\n/);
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

const ORDINALS = new Set(["first", "second", "third", "fourth", "fifth", "last", "1st", "2nd", "3rd"]);
const ASKING = new Set(["explain", "tell", "describe", "define", "mean", "meaning", "happen", "work", "note", "notes", "say", "know", "understand", "please", "simple", "simply"]);
const plainWords = (t) => new Set(t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));

// the sentence in the notes that answers the question best, and what belongs with it
function answerFromNotes(question, docs) {
  const asked = E.contentLemmas(question, E.dominantLanguage(question)).filter((w) => !ASKING.has(w.lemma) && !ASKING.has(w.surface.toLowerCase()));
  const lemmas = new Set(asked.map((w) => w.lemma));
  if (!lemmas.size) return null;
  const askedWords = [...plainWords(question)].filter((w) => ORDINALS.has(w) || /^\d+$/.test(w));
  const lower = question.toLowerCase();
  const wantsDefinition = ["what is", "what are", "what's", "what does", "define", "meaning of", "mi az", "mit jelent"].some((p) => lower.includes(p));
  let best = null;
  for (const doc of docs.slice(0, 6)) {
    const lines = linesOf(doc);
    const units = E.sentenceUnits(lines);
    const frequency = new Map();
    for (const u of units) for (const l of u.lemmas) frequency.set(l, (frequency.get(l) || 0) + 1);
    units.forEach((u, index) => {
      const matched = [...lemmas].filter((l) => u.lemmas.has(l));
      if (!matched.length) return;
      let score = matched.reduce((sum, l) => sum + Math.log(1 + units.length / (frequency.get(l) || 1)), 0);
      const inUnit = plainWords(u.text);
      score += askedWords.filter((w) => inUnit.has(w)).length * 1.5;
      if (wantsDefinition && [" is ", " are ", " means ", " equals ", ":"].some((p) => ` ${u.text.toLowerCase()} `.includes(p))) score *= 1.3;
      if (!best || score > best.score) best = { doc, lines, units, index, score, matched: new Set(matched) };
    });
  }
  if (!best) return null;
  const sentence = best.units[best.index].text;
  const top = asked.find((w) => best.matched.has(w.lemma))?.surface.toLowerCase() || "this";
  const ordinal = askedWords.find((w) => plainWords(sentence).has(w));
  const key = ordinal ? `${ordinal} ${top}` : top;
  const st = structureOf(best.lines);
  const owner = st.mains.includes(best.index) ? best.index : Object.keys(st.details).map(Number).find((k) => st.details[k].includes(best.index));
  const related = owner === undefined ? [] : [...(owner !== best.index ? [owner] : []), ...(st.details[owner] || []).filter((i) => i !== best.index)];
  const relatedText = related.slice(0, 2).map((i) => st.units[i]?.text).filter(Boolean);
  return `Here’s what your notes say about **${key}**:\n\n“${bolded(key, sentence)}”`
    + (relatedText.length ? `\n\nIt goes together with:\n${relatedText.map((t) => `• ${t}`).join("\n")}` : "")
    + `\n\nFrom *${best.doc.title}*. Want to check you’ve got it? Tap **Quiz me**.`;
}

// ---------- the tools' answers ----------
function outline(doc) {
  const lines = linesOf(doc);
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

const summary = (doc) => `ESSENTIAL SUMMARY — ${doc.title}\n\n${numbered(topicsFrom(doc.text, doc.title, 4).map((t) => t.keyPoint))}\n\nMemory check: which two ideas are easiest to confuse, and how are they different?`;

const flashcards = (doc) => `FLASHCARDS — ${doc.title}\n\n${topicsFrom(doc.text, doc.title, 6).map((t, i) => `CARD ${i + 1}\nQ: ${t.recallQuestion}\nA: ${t.keyPoint}`).join("\n\n")}`;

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

function examPlan() {
  const exam = upcomingTests()[0];
  if (!exam) return `I can build an exam plan as soon as you add an exam date in Calendar. Until then, begin with: ${priority()}`;
  const days = Math.max(0, D.daysBetween(D.today(), exam.date));
  const related = openTasks().filter((t) => exam.subject && t.subject === exam.subject).slice(0, 4);
  const tasks = related.length ? numbered(related.map((t) => `${t.title} — ${t.minutes || 25} min`))
    : "1. Review the topic map.\n2. Retrieve the main ideas without notes.\n3. Complete a short practice test.";
  return `EXAM PLAN — ${exam.title}\n\nTime remaining: ${days === 0 ? "today" : `${days} day${s1(days)}`}\n\n${tasks}\n\nFinal check: review due cards, then test yourself without reopening the material.`;
}

function priority() {
  const task = openTasks()[0];
  if (task) {
    const late = `${task.due}T${task.time || "18:00"}` < `${D.today()}T${D.minutesToClock(D.nowMinutes())}`;
    return `YOUR NEXT MOVE\n\n${task.title} — ${task.minutes || 25} minutes\n\nWhy: ${late ? "It is overdue." : "It is the strongest combination of urgency and priority."} Start only the first useful part; you do not need to finish everything in one session.`;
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
  const lines = linesOf(doc);
  const d = E.distill(lines, 3);
  if (!d.ideas.length) return `SIMPLE EXPLANATION — ${doc.title}\n\nThis material is too short for me to find its main ideas. Add a page of notes or a longer text, then ask again.`;
  const examples = E.strongestNeighbours(lines, d.ideas);
  const body = d.ideas.map((idea, i) => `${i + 1}. ${idea.sentence}`
    + (hasGap(d.prompts[i]) ? `\n   Key word: ${d.prompts[i].answer}` : "")
    + (examples[idea.id] ? `\n   Connected in your notes: ${examples[idea.id]}` : "")).join("\n\n");
  const gap = d.prompts.find(hasGap);
  return `SIMPLE EXPLANATION — ${doc.title}\n\nTopic: ${d.topic}. If you only remember three things, make it these:\n\n${body}\n\nCheck yourself: ${gap ? `Fill the gap: ${gap.question}` : "What is the central idea, in one sentence?"}`;
}

const COMMON = new Set(("the and for are was were but not you your yours with from this that these those there their they them then than what which who whom whose why how when where "
  + "does did can could would should will has have had its his her our all any some about into out one also just very more most much many get got make tell give please explain mean means know like want need here").split(" "));
const meaningful = (t) => new Set(t.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 3 && !COMMON.has(w)));
const relevance = (prompt, text) => { const b = meaningful(text); return [...meaningful(prompt)].filter((w) => b.has(w)).length; };
const aboutDocument = (prompt, doc) => relevance(prompt, `${doc.title} ${doc.text.slice(0, 6000)}`);

function groundedAnswer(prompt, doc) {
  const ranked = topicsFrom(doc.text, doc.title, 6).map((t) => ({ t, r: relevance(prompt, `${t.title} ${t.keyPoint}`) })).sort((a, b) => b.r - a.r).map((x) => x.t);
  const [central, ...rest] = ranked;
  if (!central) return MISSING;
  const supporting = rest.slice(0, 2).map((t) => `- **${t.title}:** ${t.keyPoint}`).join("\n");
  return `**Based on ${doc.title}**\n\n${central.keyPoint}${supporting ? `\n\n**Key connections**\n${supporting}` : ""}\n\n**Check your understanding:** ${central.recallQuestion}`;
}

const POINTERS = new Set("this these that it its note notes page text material file here main important summary jegyzet jegyzetek ez ezt errol lap lapon".split(" "));
// the web has no Apple Intelligence: say where open questions are answered
const generalAnswer = (prompt) => `${generateAnswer(prompt)}\n\nI couldn’t find this in your notes. For open questions on any topic, use SESSION on an iPhone with Apple Intelligence and I’ll answer them in full, still on that device.`;
const MISSING = "Choose a material from your SESSION library or attach a new text file first. I will use only that material for this study tool.";

// several notes on the same subject are read together
function combined(docs) {
  const [first] = docs;
  if (!first) return null;
  const same = first.subject ? docs.filter((d) => d.subject === first.subject) : docs;
  if (same.length < 2) return first;
  return { id: null, subject: first.subject, title: `${first.subject || "Selected"} library · ${same.length} files`, text: same.map((d) => `SOURCE: ${d.title}\n${d.text}`).join("\n\n").slice(0, 18000), stored: true };
}

function offlineReply(prompt, attachment, tool) {
  const selected = tool || inferTool(prompt);
  const docs = relevantDocuments(prompt, attachment);
  const primary = attachment || combined(docs);
  const MAKERS = { outline, summary, flashcards, keyTerms, practiceExam };
  if (MAKERS[selected]) {
    if (!primary) return MISSING;
    const text = MAKERS[selected](primary);
    const hide = ["do not show the answer", "don't show the answer", "hide the answer", "without answer", "questions only", "not show answers", "answers later"].some((p) => prompt.toLowerCase().includes(p));
    const at = text.indexOf("\n\nMARKING GUIDE");
    return hide && at > 0 ? `${text.slice(0, at)}\n\nAnswers are hidden for now. Ask me to reveal and mark them when you finish.` : text;
  }
  if (selected === "examPlan") return examPlan();
  if (selected === "weakSpots") return weakSpots();
  if (selected === "prioritize") return priority();
  if (selected === "explain") {
    if (prompt.trim() !== TOOLS.explain.prompt) {
      const answer = answerFromNotes(prompt, attachment ? [attachment] : docs);
      if (answer) return answer;
    }
    if (primary && (attachment || aboutDocument(prompt, primary) > 0)) return explanation(primary);
    return generalAnswer(prompt);
  }
  if (["task", "deadline", "today", "plan", "my exam", "what next", "study next"].some((p) => flat(prompt).includes(flat(p)))) return priority();
  const answer = answerFromNotes(prompt, [...(attachment ? [attachment] : []), ...documents()]);
  if (answer) return answer;
  if (primary && (aboutDocument(prompt, primary) > 0 || (attachment && wordsOf(prompt).some((w) => POINTERS.has(w))))) return groundedAnswer(prompt, primary);
  return generalAnswer(prompt);
}

// ---------- what it makes on the way ----------
const subjectFor = (doc, chosen) => doc.subject || chosen || D.allSubjects()[0].name;

function saveFlashcards(doc, subject) {
  const items = D.cards.all();
  const same = (c) => (c.subject || "") === subject;
  const seen = new Set(items.filter(same).map((c) => c.question.toLowerCase().trim()));
  let added = 0;
  for (const t of topicsFrom(doc.text, doc.title, 6)) {
    const question = t.recallQuestion.replace(/^Fill the gap: /, "");
    if (seen.has(question.toLowerCase().trim())) continue;
    seen.add(question.toLowerCase().trim());
    items.push({ id: D.uid(), question, answer: t.answer, context: t.keyPoint, topic: doc.title, subject, due: D.today(), interval: 0 });
    added += 1;
  }
  D.cards.save(items);
  return added;
}

// messages: [{me, text}], the last one is the question. Gives back the answer's text.
export function coachReply(messages, { attachment = null, tool = null, subject = "" } = {}) {
  const prompt = messages.filter((m) => m.me).pop()?.text || "";
  const talk = tool ? null : smallTalk(prompt);
  if (talk) return smallTalkReply(talk, attachment);
  const effective = effectivePrompt(messages);
  const resolved = resolvedTool(messages, tool);
  const sources = relevantDocuments(effective, attachment);
  const made = [];
  if (resolved === "flashcards" && sources[0]) {
    const to = subjectFor(sources[0], subject);
    const n = saveFlashcards(sources[0], to);
    made.push(n ? `Saved ${n} new adaptive card${s1(n)} to ${to}.` : `Those cards are already in ${to}.`);
  }
  const answer = offlineReply(effective, attachment, resolved);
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

export function makeQuiz(doc, asked = new Set(), count = 5) {
  const lines = linesOf(doc);
  const gaps = (size) => {
    const d = E.distill(lines, size);
    return d.ideas.map((idea, i) => [idea, d.prompts[i]]).filter(([, p]) => hasGap(p))
      .map(([idea, p]) => ({ prompt: p.question, answer: p.answer, sentence: idea.sentence, isGap: true, language: p.language }));
  };
  const core = gaps(3);
  const all = [...core, ...gaps(asked.size ? count * 3 : count + 1).filter((q) => !core.some((c) => c.sentence === q.sentence))];
  let questions = [...all.filter((q) => !asked.has(q.prompt)), ...all.filter((q) => asked.has(q.prompt))];
  if (questions.length < 2) {
    questions = topicsFrom(doc.text, doc.title, count).map((t) => ({ prompt: t.recallQuestion, answer: t.keyPoint, sentence: t.keyPoint, isGap: t.recallQuestion.includes(BLANK) }));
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
    case "answers": return `<div class="ca-ans"><button class="ca-show" type="button" data-answers="${htmlSafe(b.text.toLowerCase())}" aria-expanded="false"><span>Show ${htmlSafe(b.text.toLowerCase())}</span></button>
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
