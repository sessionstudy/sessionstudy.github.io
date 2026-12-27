// How the Coach reads words (CoachText in the app): "accelerating" and
// "acceleration", "Inertia?" and "inertia", "erő" and "ero" are the same to it.
const set = (words) => new Set(words.split(" "));

/** "This is called inertia": a sentence that starts like this leans on the one before it. */
export const LEANS = new Set("this that these those it they he she ez ezt ezek ezeket ennek".split(" "));
export const folded = (text) => String(text).toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");

/** `[{start, end, plain, stem}]`; plain is lowercase without accents. */
export function words(text) {
  const found = [];
  for (const m of String(text).matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)) {
    const plain = folded(m[0]);
    const before = text[m.index - 1];
    // the s of "Newton's" and the t of "isn't" aren't words
    if ((plain === "s" || plain === "t") && (before === "'" || before === "’")) continue;
    found.push({ start: m.index, end: m.index + m[0].length, plain, stem: stem(plain) });
  }
  return found;
}

/** " what is inertia ", to look for whole words and phrases in */
export function flat(text) {
  let t = String(text).toLowerCase().replaceAll("’", "'");
  for (const word of ["what", "who", "where", "when", "how", "that", "it"]) t = t.replaceAll(`${word}'s `, `${word} is `);
  return ` ${words(t).map((w) => w.plain).join(" ")} `;
}
export const has = (phrases, flatText) => phrases.some((p) => flatText.includes(` ${p} `));

// ---------- the same word in another form ----------
const hasVowel = (t) => /[aeiouy]/.test(t);
const ORDINALS = { "1st": "first", "2nd": "second", "3rd": "third", "4th": "fourth", "5th": "fifth", weathering: "weathering" };
export function stem(word) {
  if (ORDINALS[word]) return ORDINALS[word];
  if (word.length <= 3) return word;
  const cut = (ending, atLeast = 3) => {
    if (!word.endsWith(ending)) return null;
    const rest = word.slice(0, -ending.length);
    return rest.length >= atLeast && hasVowel(rest) ? rest : null;
  };
  for (const ending of ["ations", "ation", "ating", "ated", "ates", "ate"]) { const rest = cut(ending); if (rest) return `${rest}at`; }
  for (const ending of ["ies", "ied"]) { const rest = cut(ending, 2); if (rest) return `${rest}y`; }
  let result = word;
  const rest = cut("ings") ?? cut("ing") ?? (word.endsWith("eed") ? null : cut("ed"));
  if (rest !== null) {
    result = rest;
    // "stopped" is stop, "pulling" is pull
    const end = rest.at(-1);
    if (rest.at(-2) === end && !"lsz".includes(end) && !"aeiou".includes(end)) result = rest.slice(0, -1);
  } else if (["sses", "xes", "ches", "shes"].some((e) => word.endsWith(e))) result = word.slice(0, -2);
  else if (word.endsWith("s") && !["ss", "us", "is"].some((e) => word.endsWith(e))) result = word.slice(0, -1);
  if (result.length > 3 && result.endsWith("e")) result = result.slice(0, -1);
  return result;
}

// Hungarian adds its endings to the word: "erő", "erőt", "erőnek"
const HUNGARIAN_ENDINGS = set("t k ok ek ak ot et at ket kat nek nak ben ban bol rol tol hez hoz vel val nel nal ert re ra be ba ig je ja enek anak eben aban");
// …and puts others in front of it: "aláír" and "írták alá", "megszilárdul"
const HUNGARIAN_PREFIXES = "vissza hozza letre ossze vegig meg ala el ki be fel le at ra".split(" ");
const bare = (word) => { const prefix = HUNGARIAN_PREFIXES.find((p) => word.startsWith(p) && word.length - p.length >= (p.length > 2 && p !== "fel" ? 3 : 4)); return prefix ? word.slice(prefix.length) : word; };
export const sameStart = (a, b, hungarian) => {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 3 || !long.startsWith(short)) return false;
  if (short.length >= 5 && long.length - short.length <= (hungarian ? 5 : 3)) return true;
  return hungarian && HUNGARIAN_ENDINGS.has(long.slice(short.length));
};
export function same(a, b, hungarian = false) {
  if (sameStart(a, b, hungarian)) return true;
  if (!hungarian) return false;
  const [x, y] = [bare(a), bare(b)];
  if ((x !== a || y !== b) && (sameStart(x, b, true) || sameStart(a, y, true) || sameStart(x, y, true))) return true;
  // "szerződés" is in "békeszerződés"
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 6 || long.length - short.length < 3) return false;
  const at = long.indexOf(short.slice(0, Math.max(6, short.length - 2)));
  return at >= 3 && sameStart(long.slice(at), short, true);
}

/** One letter wrong, missing, extra or swapped (two in a long word). */
export function isTypo(a, b) {
  const allowed = Math.min(a.length, b.length) >= 9 ? 2 : 1;
  if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > allowed || a[0] !== b[0]) return false;
  let older = new Array(b.length + 1).fill(0);
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], older[j - 2] + 1);
    }
    older = row;
    row = next;
  }
  return row[b.length] <= allowed;
}

// ---------- words that aren't what a question is about ----------
export const SMALL = set(`cant wont didnt doesnt isnt arent wasnt couldnt shouldnt wouldnt havent ive im youre happen happens happened a an the and or but nor so of to in on at by for from with without into onto over under about as than then that this these those there here it its they them their he him his she her we us our you your yours i me my mine am is are was were be been being involved involve dont confused confusing lol haha hehe nice cool wow awesome have has had having do does did doing done don doesn didn isn aren wasn weren wouldn couldn shouldn can cannot could may might must shall should will would not no yes if when where why how what whats which who whom whose while until because since just only also too very really much many more most some any all both each every few other another such same own again still already ever never always often lot lots thing things way ways like get gets got getting make makes made making give gives gave go goes went going let lets want need know say says said tell tells told show shows explain explains explained describe define definition mean means meaning please thanks thank understand help work works working happen happens happened exactly actually basically between difference differences different differ compare compared versus vs example examples instance word words sentence sentences question questions answer answers topic note notes page pages text file files material materials main idea ideas important called call use used uses using ok okay hi hello hey well now find out up down one two three four five six kind kinds type types list name names sort sorts part parts concrete everything something anything nothing everyone someone anyone interesting ever study studying start starts started begin begins began quick quickly brief briefly detail details detailed deeper further continue learn teach me lesson today s t re ve ll m d`);
export const SMALL_HUNGARIAN = set(`tortent tortenni tortenhetett ala letre vegbe vissza segits segitsel segitenel a az egy es vagy de ha hogy nem igen is meg mar csak mint mert ami amely aki ahol amikor mi mit mik mirol mire mivel mibol milyen mekkora melyik melyek ki kik kinek mikor hol hova honnan miert hogyan miben mitol mennyi hany van vannak volt voltak lesz lett lenne legyen kell lehet tud tudsz tudnal tudod en te o ti ok engem teged nekem neked ez ezt ezek ezeket ennek erre errol arra arrol belole ebbol abbol rola azt azok annak itt ott most akkor kerlek legyszi mondd mond mondj meselj magyarazd magyarazz elmagyaraznad magyarazat el be fel le at ossze jelent jelenti jelentese kulonbseg kozott kozti pelda peldat peldak peldaul egyszeruen egyszerubben egyszeru roviden rovidebben konnyebben szo szoval szavakkal mukodik tortenik csinal hasznal fontos tobb tobbet nagyon egyik masik minden sok par szerint jegyzet jegyzetek jegyzetem jegyzetben anyag oldal ertem tovabb folytasd hasonlitsd mutass adj irj segits vilagos szol szolnak beszel legfontosabb lenyege lenyeg`);
const HUNGARIAN_SIGNS = set(`mi mit miert hogyan mikor milyen mennyi hany melyik melyek miben mitol magyarazd magyarazz mondj mondd meselj mutass jelent jelenti kulonbseg pelda peldat hogy egyszerubben egyszeruen roviden folytasd hasonlitsd szamold szamitsd oldd keplet keplete kerlek legyszi`);
export const isHungarian = (text) => /[áéíóöőúüű]/i.test(text) || words(text).some((w) => HUNGARIAN_SIGNS.has(w.plain));
