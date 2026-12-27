// Questions about studying itself, and what matters on a page (CoachStudy in the
// app, step by step the same). "Help me learn this", "What will be on the test?",
// "I can't focus": the words say what kind of help is wanted, whichever way
// they're put, as long as the message isn't about a subject of its own.
import * as E from "./engine.js";
import { list } from "./request.js";
import { essentials } from "./outline.js";
import { termsIn } from "./cardmaker.js";
import { flat, words, has, isHungarian, LEANS, SMALL, SMALL_HUNGARIAN } from "./coachtext.js";
import { concepts, conceptsIn } from "./facts.js";
import { withoutBullet } from "./autopilot.js";

// ---------- what kind of help ----------
const LEARN = list("learn* study* studied studies studying revise* revising revision memoris* memoriz* prepar* cram* tanul* megtanul* felkeszul* keszul* atismetel* ismetel* magol* bemagol*");
const KEEP = list("remember* memoris* memoriz* forget* forgot* forgetting jegyez* jegyzem megjegyez* emlekez* elfelejt* felejt*");
const FORGET = list("forget* forgot* elfelejt* felejt*");
const KNOW = list("know understand master pass tudni tudnom tudnunk tudjak megerteni megertsem erteni atmenni");
const TEST = list("test tests exam exams quiz dolgozat* dolgozot* doga* teszt* vizsga* zh* temazaro* felelet* felel* felelni");
const SOON = list("tomorrow tonight today morning hour hours last minute night late holnap* ma este reggel* ejszaka oran ora orank* utolso percben");
const FEAR = list("nervous* stress* anxious anxiety panic* afraid scared scary worried worry worrying fear felek izgul* ideges* stressz* aggod* panik* szorong*");
const BORED = list("bored boring boredom lazy laziness unmotivated motivat* motivac* motival* unom unalmas* unatkoz* lusta* kedv kedvem");
const FOCUS = list("concentrat* focus* distract* attention procrastinat* koncentral* osszpontosit* figyelni figyelnem figyelmem elkalandoz* halogat* halogatom");
const REST = list("sleep* asleep tired exhausted awake alud* alvas* aludni faradt* kimerult*");
const BEGIN = list("start* begin* elkezd* nekiall* nekikezd* kezd* kezdjem nekiulni");
const FIRST = list("first order elso eloszor elsokent sorrend* kezdjem kezdjek");
const POINTS_HERE = list("this that these it all everything here file files note notes page pages text document material ez ezt ezek ezeket ebbol ezekbol errol belole mindent mind anyag* jegyzet* fajl* oldal* szoveg*");
const OTHER = list(`best better better good well effective effectively efficiently efficient fast faster quickly quick easy easier easily tip tips advice way ways method methods technique techniques
  help time long much day days minutes able trying feel feeling feels bit always never keep keeps before after during school homework lesson
  jol jobban gyorsan gyorsabban hatekony* konnyen konnyebben tipp* tanacs* modszer* segits segits* segitsel segitenel ido ideig idot mennyit nap napig percet perc
  tudok sehogy probalok mindig soha elott utan kozben alatt iskola* suli* lecke* hazi* fontos fontosabb kerdez* kerdes* kerdezhet* jon jonnek ask asked asks come comes question questions likely probably varhato* lehetnek
  dates names formulas evszam* datumok* datumokat nevek neveket szavak szavakat kepletek kepleteket`);
const HOW = ["how", "hogyan", "hogy", "best way", "tips", "tipp", "tippek", "modszer"];
const LONG = ["how long", "how much", "how many hours", "mennyit", "mennyi ideig", "hany orat", "hany ora", "meddig"];
const LOST = ["can", "cant", "cannot", "don", "dont", "hard", "difficult", "struggle", "struggling", "how", "nem", "nehez", "hogyan", "hogy", "keptelen"];

/** `{kind: "advice", title}`, `{kind: "learn"}`, `{kind: "onTest"}`, or null when it's about something else. */
export function studyHelp(text) {
  const all = words(text), t = flat(text);
  if (!all.length || all.length > 30) return null;
  const roles = [LEARN, KEEP, KNOW, TEST, SOON, FEAR, BORED, FOCUS, REST, BEGIN, FIRST, POINTS_HERE, OTHER];
  // anything that isn't about studying: then it's a question about that
  if (all.some((w) => w.plain.length > 1 && !/^\d+$/.test(w.plain) && !SMALL.has(w.plain) && !SMALL_HUNGARIAN.has(w.plain) && !roles.some((is) => is(w.plain)))) return null;
  const says = (is) => all.some((w) => is(w.plain));
  const tip = (title) => ({ kind: "advice", title });
  const studies = says(LEARN) || says(TEST) || says(KEEP), asksHow = has(HOW, t);

  if (says(FEAR)) return tip("Exam nerves");
  if (says(REST)) return tip("Sleep and studying");
  if (says(BORED)) return tip("Finding the will to study");
  if (says(FOCUS)) return tip("Staying focused");
  if (has(LONG, t) && says(LEARN)) return tip("How long to study");
  if (says(TEST) && says(SOON) && (asksHow || says(LEARN) || has(LOST, t))) return tip("A test very soon");
  if (says(BEGIN) && !says(FIRST) && has(LOST, t)) return tip("Getting started");
  if (says(KEEP) && (asksHow || has(LOST, t) || says(FORGET))) return tip("Remembering things");
  if (says(TEST) && !says(LEARN) && !says(KNOW) && has(["what", "which", "mi", "mit", "mik", "mire", "milyen"], t)) return { kind: "onTest" };
  const pointsHere = says(POINTS_HERE);
  if (asksHow && says(LEARN) && !pointsHere) return tip("How to study");
  if ((says(LEARN) || says(KNOW)) && (pointsHere || says(FIRST) || (studies && has(["help", "segits", "segitsel", "segitenel"], t)))) return { kind: "learn" };
  return null;
}
/** The advice a message asks for, as an idea like any other. */
export function adviceFor(text) {
  const help = studyHelp(text);
  return help?.kind === "advice" ? concepts.find((c) => c.title === help.title) || null : null;
}

// ---------- what matters on a page ----------
const EXAMPLES = ["for example", "example", "for instance", "e g", "such as", "peldaul", "pelda", "pl"];
/** "A book on a table stays still…": something that happens, not the idea it shows */
export function isExampleLine(text) {
  const t = flat(text);
  return has(EXAMPLES, t) || (/^ (?:a|an|egy) /.test(t) && !isHungarian(text) && !has(["is", "are", "means", "was", "were", "called"], t));
}
export const leansBack = (text) => LEANS.has(words(text)[0]?.plain);
/** Something the Coach knows that the sentence starts with */
export function conceptAt(text) {
  const start = words(text).slice(0, 5);
  return start.length ? conceptsIn(text.slice(0, start.at(-1).end)).find((c) => c.start <= 2)?.concept || null : null;
}

/** The main ideas in the order they stand on the page: `[{text, term, example, concept}]` */
export function ideasOn(doc, count) {
  const lines = String(doc.text).slice(0, 15000).split(/\r?\n/).map(withoutBullet);
  const terms = termsIn(lines);
  if (terms.length) return terms.slice(0, count).map((t) => ({ text: `**${t.term}**: ${t.meaning}`, term: t.term, example: null, concept: null }));
  const matters = E.vocabularyPairs(lines) ? null : essentials(doc.text, count);
  if (matters) return matters.map((text) => ({ text, term: null, example: null, concept: conceptAt(text) }));
  const units = E.sentenceUnits(lines).map((u) => u.text);
  const isIdea = (idea) => !leansBack(idea.sentence) && !isExampleLine(idea.sentence);
  let ideas = [];
  // examples and "This is called…" make room for the next idea
  for (let size = count; size <= count + 6; size += 1) {
    const all = E.distill(lines, size).ideas;
    ideas = all.filter(isIdea);
    if (ideas.length >= count || all.length < size) break;
  }
  if (!ideas.length) ideas = E.distill(lines, count).ideas;
  return ideas.slice(0, count).map(({ sentence }) => {
    const next = units.slice(units.indexOf(sentence) + 1);
    const leans = units.includes(sentence) && next[0] && leansBack(next[0]) ? next.shift() : null;
    return {
      text: leans ? `${sentence} ${leans}` : sentence, term: null,
      example: units.includes(sentence) && next[0] && isExampleLine(next[0]) ? next[0] : null,
      concept: conceptAt(sentence),
    };
  });
}
