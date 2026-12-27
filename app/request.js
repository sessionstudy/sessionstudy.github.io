// What a message asks the Coach to make (CoachRequest in the app, step by step
// the same). It doesn't look for whole sentences: it knows what each word does,
// in every form of it ("csináljon", "készítenél", "fogalomkártyákat"), and reads
// the message together with what was made and said before it.
import { flat, has, words, isTypo, SMALL, SMALL_HUNGARIAN } from "./coachtext.js";

// ---------- words by what they do; a * stands for every ending ----------
export const list = (text) => {
  const all = text.trim().split(/\s+/);
  const exact = new Set(all.filter((w) => !w.endsWith("*"))), starts = all.filter((w) => w.endsWith("*")).map((w) => w.slice(0, -1));
  return (word) => exact.has(word) || starts.some((s) => word.startsWith(s));
};
const MAKE = list(`make makes making made create* build* generat* turn turned convert* write prepar* produc* give design* extract*
  csinal* keszit* keszits* gyart* general* alakit* atalakit* irj* ird* adj* adnal* rakj* rakd* tegy* tedd* hozz* osszeallit* kigyujt*`);
const WANT = list(`need want wants wanna like get can could kell* szeretn* akar* kernek kerek kerem kerlek legyen* lehet* lehessen tudnal* tudsz* hasznalj*`);
// "Mi a lényeg ebben?", "What matters most here?": the whole page is meant, not one thing on it
const ESSENCE = list(`lenyeg* legfontosabb* fontos fontosak important matter matters gist takeaway takeaways essential essentials`);
const PAGE = list(`anyag* tananyag* jegyzet* szoveg* lecke* fajl* file* dokumentum* pdf* oldal* tetel* tankonyv* note notes page pages text material lesson chapter`);
const AROUND = list(`mi mik mit miket ez ezt ezek ezeket ebben ebbol ennek errol az a azt is itt benne belole most meg csak kerlek legyszi le el ki ossze nekem szamomra szedd szedj szednad gyujtsd gyujts gyujtsed emeld emelj keresd talald mondd mondj mondanad ird irj add adj mutasd foglald szol szolna van volt leg resz* dolog dolgok dolgot dolgokat gondolat* pont* informacio* tudnom tudni tudnivalo* kell kellene erdemes
  what which is are was the most in here from this that these those out of my it its to about know do does i we need should will be point points idea ideas thing things part parts bit bits info information main key big biggest really actually tell me show find give get list pull pick out please can could you megtanulnom megtanulni learn`);
export function asksForEssence(flat) {
  const words = flat.trim().split(" "), has = (phrases) => phrases.some((p) => flat.includes(` ${p} `));
  const isAsked = words.some(ESSENCE)
    || has(["main point", "main points", "main idea", "main ideas", "key point", "key points", "main things"])
    || (has(["kell tudnom", "kell tudni", "kell megtanulnom", "kell megtanulni", "need to know", "need to learn", "should i know"]) && words.some((w) => PAGE(w) || ["ebbol", "errol", "belole", "this", "here", "it"].includes(w)));
  // "Is it important?" asks about what was said before
  if (["is", "are", "was", "does", "why", "how", "miert"].includes(words[0])) return false;
  return isAsked && words.every((w) => ESSENCE(w) || PAGE(w) || AROUND(w));
}
const CHANGE = list(`change* switch* put add redo rather instead valtoztat* cserel* atir* modosit* javits* helyett inkabb`);
const AGAIN = list(`more another again additional extra new different other others further tobb* meg megint ujra uj ujat ujakat ujabb* mas masik* masok* masfajta tovabbi*`);
const QUESTION = list("how what why when who where which whose is are was were does did do has have miert hogyan hogy mi mit mik mikor ki kik hol melyik melyek mennyi hany milyen van vannak");

// what can be made
const CARD = list("card cards karty*");
const REAL_CARD = list("flashcard* fogalomkarty* tanulokarty* szokarty* villamkarty* memoriakarty* tankarty*");
const CONCEPT_CARD = list("fogalomkarty*");
const CARD_NAMES = ["flashcard", "flashcards", "fogalomkartya", "fogalomkartyak", "fogalomkartyat", "fogalomkartyakat", "tanulokartya", "tanulokartyak", "tanulokartyakat"];
const THINGS = [
  // [tool, words that say it all, words that need "make" beside them, spelled out for a slip of the finger]
  ["practiceExam", list("probavizsga* probadolgozat* probateszt* mintadolgozat* feladatsor*"), list("exam exams test tests worksheet* dolgozat* vizsga* teszt* doga* zh*"), ["probavizsga", "probadolgozat"]],
  ["outline", list("outlin* vazlat*"), list("structure* felepites*"), ["outline", "vazlat", "vazlatot"]],
  ["summary", list("summar* osszefoglal* osszegez* osszegz* kivonat* recap*"), list("overview* attekintes* lenyeg* roviditett*"), ["summary", "summarize", "summarise", "osszefoglalo", "osszefoglalas", "osszefoglalot"]],
  ["quiz", list("quiz* kviz* kikerdez* kerdezz* kerdezget* tesztelj*"), list("question questions kerdes*"), ["quizz"]],
  ["keyTerms", list("kulcsszo* kulcsszav* kulcsfogal* glossary szojegyzek*"), list("terms concepts definitions fogalmak* fogalmai* kifejezes*"), ["kulcsfogalmak"]],
];
const PREPARE = list("keszul* felkeszul* tanul* prepare preparing revise revision study");
const TOWARDS = list("dolgozatra dogara vizsgara tesztre zhra temazarora exam test exams tests");

// how a card should ask
const WHOLE = list("whole full entire complete egesz* teljes*");
const ANSWER = list("answer answers response* reply sentence* definition* text thing meaning* explanation* valasz* mondat* definicio* szoveg* fogalm* fogalom jelentes* meghatarozas* magyarazat* leiras*");
const EVERYTHING = list("everything all mindent egeszet teljeset vegig");
const WRITE = list("write writing written type typing typed irni irjam irjuk beirni beirjam leirni leirjam gepelni begepelni megirni fogalmazni");
const NOT = list("not no don dont without never isn isnt instead rather ne nem nincs* sincs*");
const NOT_AFTER = list("nelkul helyett");
const ONE = list("one single just only 1 egy egyetlen csak egyszavas");
const WORD = list("word words szo szot szora szavas szavasak szavak* szavat");
const GAP = list("gap gaps blank blanks missing hianyz* hianyos* kiegeszit* lyuk* kihagy* leave leaves");

// what it's made of
const OWN_CARDS = list("due today mai mara kartyam kartyaim* sajat");
const POINTS = list(`it this that these those them file files document* notes note material page pages same previous last before earlier
  ez ezt ezek ezeket ebbol ezekbol erre errol azt azokat abbol azokbol arra arrol belole beloluk rola roluk hozza ehhez ahhoz
  fajl* dokumentum* jegyzet* anyag* oldal* feltolt* elozo* multkori* tegnapi* iment* korabbi* ugyanez* ugyanaz*`);
const NUMBERS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20,
  ket: 2, ketto: 2, kettot: 2, harom: 3, harmat: 3, negy: 4, negyet: 4, ot: 5, otot: 5, hat: 6, hatot: 6, het: 7, hetet: 7, nyolc: 8, nyolcat: 8, kilenc: 9, kilencet: 9, tiz: 10, tizet: 10, tizenketto: 12, tizenot: 15, tizenotot: 15, husz: 20, huszat: 20 };
const POLITE = list(`please pls plz thanks thank you me my i the a an of from for to into with in on and but so ok okay now just some few all also as be is are should would will let lets
  az egy es is de hogy ha majd most akkor nekem nekunk kerlek legyszi legyszives lecci szepen jo oke okes szia hello hey hi igen persze par nehany osszes minden mind darab db ki le be`);

const near = (p, isA, isB, room) => p.some((a, i) => isA(a) && p.slice(i + 1, i + 1 + room).some(isB));

/** "whole", "gap" or null: does it say how the cards should ask? */
function styleOfWords(p) {
  if (p.some(CONCEPT_CARD)) return "whole";
  if (near(p, WHOLE, ANSWER, 3)) return "whole";
  if (p.some(EVERYTHING) && p.some(WRITE)) return "whole";
  const oneWord = (from) => p.slice(from + 1, from + 6).some((w, i, rest) => ONE(w) && rest.slice(i + 1, i + 4).some(WORD));
  // "not just one word", "ne egy-egy szó", "without gaps", "more than one word"
  if (p.some((w, i) => (NOT(w) && (oneWord(i) || p.slice(i + 1, i + 5).some(GAP) || WORD(p[i + 1] || ""))) || ((w === "more" || w === "tobb") && /^(?:than|mint)$/.test(p[i + 1] || "") && oneWord(i + 1)))) return "whole";
  if (p.some((w, i) => (GAP(w) || WORD(w)) && p.slice(i + 1, i + 3).some(NOT_AFTER))) return "whole";
  if (p.some(GAP) || p.some((w, i) => ONE(w) && WORD(p[i + 1] || ""))) return "gap";
  return null;
}
/** "10 cards", "még tízet" */
function countOf(p) {
  for (let i = 0; i < p.length; i += 1) {
    const n = /^\d{1,2}$/.test(p[i]) ? Number(p[i]) : NUMBERS[p[i]];
    if (n > 1 && n <= 40 && !WORD(p[i + 1] || "")) return n;
  }
  return null;
}
const HEADS = [["PRACTICE EXAM", "practiceExam"], ["SMART OUTLINE", "outline"], ["ESSENTIAL SUMMARY", "summary"], ["ACTIVE-RECALL QUIZ", "quiz"], ["FLASHCARDS", "flashcards"], ["KEY TERMS", "keyTerms"]];
/** What the Coach made last, going back from the end of the conversation */
export function lastMade(messages) {
  for (const m of [...messages].reverse()) {
    if (m.me) continue;
    const own = m.text.trim().replace(/#/g, "").trim();
    const head = HEADS.find(([h]) => own.startsWith(h));
    if (head) return head[1];
  }
  return null;
}
const madeCards = (messages) => messages.some((m) => !m.me && m.text.trim().startsWith("FLASHCARDS"));

/** "Cards about the treaty", "kártyákat Trianonról": the part of the page they should be about */
function topicOf(p, isKnown) {
  const isTopic = (w) => w && w.length > 3 && !isKnown(w) && !SMALL.has(w) && !SMALL_HUNGARIAN.has(w);
  const at = p.findIndex((w) => w === "about" || w === "on" || w === "covering");
  const english = at < 0 ? [] : p.slice(at + 1, at + 6).filter(isTopic);
  const hungarian = p.filter((w) => /(?:rol|bol)$/.test(w) && isTopic(w)).map((w) => w.slice(0, -3));
  return [...english, ...hungarian].filter((w) => w.length > 3);
}

/**
 * What the last message wants made: `{tool, style, count, more, toReview, topic, isBare, made}`.
 * `named`: what whole phrases said already (inferTool), or null.
 * `more`: more of the cards that are there, `topic`: words of the part it's about,
 * `isBare`: it names nothing of its own, `made`: what the Coach made last.
 */
export function read(messages, named = null) {
  const text = messages.filter((m) => m.me).pop()?.text || "";
  const p = words(text).map((w) => w.plain);
  const before = messages.slice(0, messages.map((m) => m.me).lastIndexOf(true));
  const cardsBefore = madeCards(before), made = lastMade(before);
  const isLong = p.length > 40;
  const asksSomething = QUESTION(p[0] || "");
  const wantsMade = p.some(MAKE), wants = wantsMade || p.some(WANT) || p.some(CHANGE);
  const style = isLong ? null : styleOfWords(p), count = isLong ? null : countOf(p), more = p.some(AGAIN);
  const isRealCard = p.some((w) => REAL_CARD(w) || CARD_NAMES.some((n) => isTypo(w, n)));
  const isCard = isRealCard || p.some(CARD);
  const isOwn = p.some(OWN_CARDS) || p.some((w, i) => w === "my" && (CARD(p[i + 1] || "") || REAL_CARD(p[i + 1] || "")));
  // "what is a flashcard?" isn't a wish for one, "how about flashcards?" is
  if (named === "flashcards" && asksSomething && !wants && p[1] !== "about") named = null;

  let tool = null;
  // about the cards that are there: another kind of them, more of them, or where they are
  const changesCards = cardsBefore && (!asksSomething || wants) && (style !== null || (count !== null && p.length <= 6) || (more && isCard));
  const newCards = isCard && (isRealCard ? !asksSomething || wants : !isOwn && (!asksSomething || wantsMade) && (wants || more || count !== null || style !== null || p.length <= 3));
  if ((changesCards || newCards) && (!named || named === "keyTerms" || named === "explain")) tool = "flashcards";
  tool ||= named;
  if (!tool && !isLong) {
    if (p.some(PREPARE) && p.some(TOWARDS) && !asksSomething && !wantsMade) tool = "examPlan";
    else {
      const found = THINGS.find(([, says, needsMake, names]) => p.some((w) => says(w) || names.some((n) => isTypo(w, n))) ? !asksSomething || wants : wantsMade && !asksSomething && p.some(needsMake));
      if (found) [tool] = found;
    }
  }
  // "put them in Review", "where are my cards?"
  const asksWhere = !isLong && isCard && ["where", "hol", "hova"].includes(p[0]);
  const toReview = !tool && (asksWhere || cardsBefore && !asksSomething && has(["review", "reviews", "ismetles", "ismetlesbe", "ismetleshez", "ismetlesben", "ismetlesre", "atismetles", "atismetlesbe"], flat(text)));
  const known = [MAKE, WANT, CHANGE, AGAIN, CARD, REAL_CARD, CONCEPT_CARD, WHOLE, ANSWER, EVERYTHING, WRITE, NOT, NOT_AFTER, ONE, WORD, GAP, POINTS, POLITE, PREPARE, ...THINGS.flatMap(([, a, b]) => [a, b])];
  const isKnown = (w) => known.some((is) => is(w)) || /^\d+$/.test(w) || Boolean(NUMBERS[w]) || CARD_NAMES.some((n) => isTypo(w, n));
  const isBare = p.every((w) => isKnown(w) || w.length < 3);
  // "még", "more", "another": what was made last, once more
  if (!tool && !isLong && !asksSomething && more && isBare && ["flashcards", "quiz", "practiceExam"].includes(made)) tool = made;
  return { tool, style, count, more: more && tool === "flashcards" && cardsBefore, toReview, topic: ["flashcards", "quiz", "outline"].includes(tool) ? topicOf(p, isKnown) : [], isBare, made };
}

/** How the cards should ask, as it was said last in this conversation; null when it never was. */
export function styleSaid(messages) {
  for (let end = messages.length; end > 0; end -= 1) {
    if (!messages[end - 1].me) continue;
    const { tool, style } = read(messages.slice(0, end));
    if (tool === "flashcards" && style) return style;
  }
  return null;
}

/** Does it only ask for something to be made? Then it isn't what the next question is about. */
export function isRequest(text) {
  const { tool, isBare } = read([{ me: true, text }]);
  return tool !== null && isBare;
}
