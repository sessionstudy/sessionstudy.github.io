// Dates that lead a line (CoachTimeline in the app): "1920 : numerus clausus",
// "1918. október 30-31. – győz a forradalom", "1919. március 21.– augusztus 1. a
// proletárdiktatúra", "4 June 1920: the Treaty of Trianon". Each is a card of its own.
const MONTH = "(?:jan(?:uár|uary)?|febr?(?:uár|uary)?|márc(?:ius)?|mar(?:ch)?|ápr(?:ilis)?|apr(?:il)?|máj(?:us)?|may|jún(?:ius)?|june?|júl(?:ius)?|july?|aug(?:usztus|ust)?|szept(?:ember)?|sept?(?:ember)?|okt(?:óber)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?!\\p{L})\\.?";
const YEAR = "(?:(?:i\\.\\s?e\\.|kr\\.\\s?[eu]\\.|kb\\.)\\s?)?\\d{3,4}(?!\\d)";
const DAY = "\\d{1,2}(?!\\d)";
const TO = "\\s?[–—-]\\s?";
const NTH = "(?:st|nd|rd|th)?";
const FULL = `${YEAR}\\.?\\s?${MONTH}(?:\\s?${DAY}(?:${TO}${DAY}(?!\\.?\\s?${MONTH}))?\\.?)?(?:${TO}(?:${YEAR}\\.?\\s?)?${MONTH}(?:\\s?${DAY}\\.?)?)?`;
const ENGLISH = `(?:${DAY}${NTH}\\s${MONTH}|${MONTH}\\s${DAY}${NTH},?|${MONTH})\\s\\d{4}(?!\\d)`;
const YEARS = `${YEAR}(?:\\.?${TO}\\d{2,4}(?!\\d))?\\.?`;
/** a date, also with an ending: "1920-ban", "június 4-én" */
const DATE = `(?:${FULL}|${ENGLISH}|${YEARS})(?:-\\p{L}{1,4}(?!\\p{L}))?`;

const ONLY = new RegExp(`^${DATE}$`, "iu");
const MARKED = new RegExp(`^(${DATE})\\s*(?:[:=]\\s*|[–—-]\\s+(?!\\d))(?!${MONTH})(\\S.*)$`, "iu");
const LED = new RegExp(`^(${DATE})\\s+(?!${MONTH})(\\p{L}.*)$`, "iu");
// "1920 után" and "1918 was" only start a sentence
const GOES_ON = /^(?:és|s|vagy|után|előtt|óta|körül|között|végén|elején|közepén|volt|voltak|lett|and|or|was|were|is|are|to|after|before)(?!\p{L})/iu;
// where the next date starts in a line that holds several
const NEXT = new RegExp(`\\s+(?=${YEAR}\\.\\s?${MONTH}\\s?${DAY}(?:${TO}${DAY})?\\.[\\s–—-]|${YEARS}\\s*:\\s|${YEARS}\\s[–—-]\\s\\p{L})`, "giu");
const INSIDE = new RegExp(`(?:[–—-]|(?:^|\\s)(?:a|az|és|vagy|the|and|or|in|on|from|to|until|of|${MONTH}|${MONTH}\\s${DAY}${NTH},?))$`, "iu");

export const isDate = (text) => ONLY.test(text);
const ONLY_MONTH = new RegExp(`^${MONTH}$`, "iu");
export const isMonth = (word) => ONLY_MONTH.test(word);

/** The date a line starts with and what happened then; `loose`: also with nothing between the two */
export function datedPair(line, loose, isTimeline = false) {
  const marked = line.match(MARKED);
  const m = marked || (loose && line.match(LED));
  if (!m || GOES_ON.test(m[2])) return null;
  const [term, meaning] = [m[1].trim(), m[2].trim()];
  // "300 g flour" and "1500 m" aren't years; "896 honfoglalás" is one among others
  if (!marked && /^\d+$/.test(term) && !(/^\p{L}{4}/u.test(meaning) && (isTimeline || /^[12]\d{3}$/.test(term)))) return null;
  return { term, meaning };
}

/** The page with one date on each line; null when it isn't made of dates. */
export function timelineOf(lines) {
  const pieces = lines.flatMap((line) => {
    const cut = [];
    let from = 0;
    for (const m of line.matchAll(NEXT)) {
      if (!m.index || INSIDE.test(line.slice(0, m.index))) continue;
      cut.push(line.slice(from, m.index));
      from = m.index + m[0].length;
    }
    return [...cut, line.slice(from)];
  });
  return pieces.filter((l) => datedPair(l, true)).length >= 3 ? pieces : null;
}

/** One date can have more than one event: "numerus clausus; földreform" */
export function together(first, second) {
  if (first.toLowerCase().includes(second.toLowerCase())) return first;
  return `${first.replace(/[.;,]$/, "")}; ${second}`;
}
