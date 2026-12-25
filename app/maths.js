// Sums, equations and physics formulas, worked out step by step on the
// device (CoachMaths in the app, so both write the same steps).
import { flat as flatOf, has as hasWords } from "./coachtext.js";

export function mathsAnswer(text) {
  const t = tidy(text);
  return percentage(t) ?? average(t) ?? shape(t) ?? equation(t) ?? sum(t) ?? conversion(t) ?? physics(t);
}

// ---------- reading and writing numbers ----------
const SIGNS = [["×", "*"], ["·", "*"], ["⋅", "*"], ["÷", "/"], ["−", "-"], ["–", "-"], ["²", "^2"], ["³", "^3"], ["√", " sqrt "], ["’", "'"], ["½", "0.5"]];
/** One way of writing for every sign: "3 × 4²" becomes "3 * 4^2". */
function tidy(text) {
  let result = String(text);
  for (const [sign, plain] of SIGNS) result = result.replaceAll(sign, plain);
  // 3,5 is three and a half; 12,000 is twelve thousand
  return result.replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d)/g, "$1.$2");
}

export function shown(value) {
  if (Math.abs(value) >= 1e15) {
    const power = Math.floor(Math.log10(Math.abs(value)));
    return `${shown(value / 10 ** power)} × 10^${power}`;
  }
  const trimmed = (digits) => Math.abs(value).toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
  let text = trimmed(4);
  if (text === "0" && value !== 0) text = trimmed(8);
  const [whole, rest] = text.split(".");
  if (whole.length > 4) text = whole.replace(/\B(?=(\d{3})+$)/g, ",") + (rest ? `.${rest}` : "");
  return value < 0 && text !== "0" ? `−${text}` : text;
}

const NUMBER = "(-?\\d+(?:\\.\\d+)?)";
/** What the brackets of a pattern caught, in every place it's found; not right after a letter of `behind`. */
function matches(pattern, text, { exactCase = false, behind = null } = {}) {
  const expression = new RegExp(pattern, exactCase ? "y" : "iy");
  const found = [];
  for (let at = 0; at < text.length;) {
    expression.lastIndex = at;
    const m = behind && at > 0 && behind.test(text[at - 1]) ? null : expression.exec(text);
    if (!m) { at += 1; continue; }
    found.push([...m].map((part) => part ?? ""));
    at += Math.max(1, m[0].length);
  }
  return found;
}
const count = (pattern, text) => matches(pattern, text).length;

// ---------- percentages ----------
function percentage(text) {
  const percent = `${NUMBER}\\s*(?:%|percent|per cent|szazalek|százalék)[a-záéíóöőúüű-]*`;
  const values = (pattern) => { const m = matches(pattern, text)[0]; return m ? m.slice(1).map(Number) : null; };
  let found = values(`(?:what|how many)\\s+(?:percent|per cent|percentage|%)\\s+of\\s+${NUMBER}\\s+is\\s+${NUMBER}`);
  if (found && found[0] !== 0) return ratio(found[1], found[0]);
  found = values(`${NUMBER}\\s+(?:is|as)\\s+(?:what|a|which)\\s+(?:percent|per cent|percentage|%)\\s+of\\s+${NUMBER}`);
  if (found && found[1] !== 0) return ratio(found[0], found[1]);
  for (const [words, sign] of [["increased?|raised?|plus|more|up", 1], ["decreased?|reduced?|minus|less|off|down|discount", -1]]) {
    found = values(`(?:${words})\\s+${NUMBER}\\s+by\\s+${percent}`) ?? values(`${NUMBER}\\s+(?:is\\s+)?(?:${words})\\s+(?:by\\s+)?${percent}`);
    if (found) {
      const share = (found[0] * found[1]) / 100;
      return `1. ${shown(found[1])}% of ${shown(found[0])} is ${shown(share)}\n`
        + `2. ${sign > 0 ? "Add it" : "Take it away"}: ${shown(found[0])} ${sign > 0 ? "+" : "−"} ${shown(share)} = **${shown(found[0] + sign * share)}**`;
    }
  }
  const share = values(`${percent}\\s+of\\s+${NUMBER}`) ?? values(`${NUMBER}(?:-?\\s*n[ae]k)?\\s+(?:a\\s+|az\\s+)?${percent}`)?.reverse();
  if (!share || share.length !== 2) return null;
  return `1. Turn the percentage into a decimal: ${shown(share[0])} ÷ 100 = ${shown(share[0] / 100)}\n`
    + `2. Multiply: ${shown(share[0] / 100)} × ${shown(share[1])} = **${shown((share[0] / 100) * share[1])}**`;
}
const ratio = (part, whole) => `1. Divide the part by the whole: ${shown(part)} ÷ ${shown(whole)} = ${shown(part / whole)}\n2. Times 100: **${shown((part / whole) * 100)}%**`;

// ---------- averages ----------
function average(text) {
  const words = flatOf(text);
  const values = matches(`${NUMBER}(?![a-z\\d%])`, text, { behind: /[a-z\d.]/i }).map((m) => Number(m[1]));
  if (values.length < 3) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const list = (all, sign) => all.map(shown).join(sign);
  if (hasWords(["median", "medianja"], words)) {
    const half = Math.floor(sorted.length / 2);
    const middle = sorted.length % 2 === 1 ? `The one in the middle is **${shown(sorted[half])}**`
      : `The two in the middle are ${shown(sorted[half - 1])} and ${shown(sorted[half])}. Halfway between them is **${shown((sorted[half - 1] + sorted[half]) / 2)}**`;
    return `1. Put them in order: ${list(sorted, ", ")}\n2. ${middle}`;
  }
  if (hasWords(["mean", "average", "atlag", "atlaga", "atlagot"], words)) {
    const total = values.reduce((a, b) => a + b, 0);
    return `1. Add them up: ${list(values, " + ")} = ${shown(total)}\n2. Divide by how many there are: ${shown(total)} ÷ ${values.length} = **${shown(total / values.length)}**`;
  }
  return null;
}

// ---------- shapes ----------
function shape(text) {
  const words = flatOf(text);
  const has = (list) => hasWords(list, words);
  const found = matches(`${NUMBER}\\s*(mm|cm|km|m)?(?![\\d^])`, text, { behind: /[a-z\d.^]/i });
  const values = found.map((m) => Number(m[1]));
  const named = found.find((m) => m[2]);
  const unit = named ? ` ${named[2]}` : "";
  const squared = unit ? `${unit}²` : "";

  if (values.length === 2 && has(["hypotenuse", "pythagoras", "right triangle", "right angled triangle", "atfogo", "pitagorasz"])) {
    const [a, b] = values;
    if (has(["leg", "other side", "befogo"]) && has(["hypotenuse", "atfogo"])) {
      const long = Math.max(a, b), short = Math.min(a, b), rest = long * long - short * short;
      return `**a² + b² = c²**\n\n1. The side you want: a² = ${shown(long)}² − ${shown(short)}² = ${shown(rest)}\n2. Take the square root: **a = ${shown(Math.sqrt(rest))}${unit}**`;
    }
    const square = a * a + b * b;
    return `**a² + b² = c²**\n\n1. Put the sides in: ${shown(a)}² + ${shown(b)}² = ${shown(a * a)} + ${shown(b * b)} = ${shown(square)}\n2. Take the square root: **c = ${shown(Math.sqrt(square))}${unit}**`;
  }
  const wantsArea = has(["area", "terulet", "terulete", "teruletet"]);
  if (values.length === 1 && has(["circle", "circumference", "kor", "radius", "diameter", "sugar", "sugaru", "atmero", "atmeroju"])) {
    const isDiameter = has(["diameter", "atmero", "atmeroju"]);
    const radius = isDiameter ? values[0] / 2 : values[0];
    const start = isDiameter ? `The radius is half of the diameter: ${shown(values[0])} ÷ 2 = ${shown(radius)}` : `The radius is ${shown(radius)}`;
    if (wantsArea) return `**Area = π × r²**\n\n1. ${start}\n2. Put it in: π × ${shown(radius)}² = **${shown(Math.PI * radius * radius)}${squared}**`;
    if (has(["circumference", "perimeter", "kerulet", "kerulete", "around"])) return `**Circumference = 2 × π × r**\n\n1. ${start}\n2. Put it in: 2 × π × ${shown(radius)} = **${shown(2 * Math.PI * radius)}${unit}**`;
  }
  if (values.length === 2 && wantsArea && has(["rectangle", "rectangular", "room", "teglalap", "triangle", "haromszog"])) {
    const product = values[0] * values[1];
    return has(["triangle", "haromszog"])
      ? `**Area = base × height ÷ 2**\n\n1. ${shown(values[0])} × ${shown(values[1])} = ${shown(product)}\n2. Half of it: **${shown(product / 2)}${squared}**`
      : `**Area = length × width**\n\n${shown(values[0])} × ${shown(values[1])} = **${shown(product)}${squared}**`;
  }
  return null;
}

// ---------- sums and equations ----------
// [c₀, c₁, c₂] is c₀ + c₁x + c₂x², enough for every equation up to a quadratic one
const number = (n) => [n, 0, 0];
const X = [0, 1, 0];
const plus = (a, b) => a.map((n, i) => n + b[i]);
const minus = (a, b) => a.map((n, i) => n - b[i]);
const isNumber = (p) => p[1] === 0 && p[2] === 0;
const times = (a, b) => (a[2] * b[1] === 0 && a[1] * b[2] === 0 && a[2] * b[2] === 0
  ? [a[0] * b[0], a[0] * b[1] + a[1] * b[0], a[0] * b[2] + a[1] * b[1] + a[2] * b[0]] : null);
const at = (p, x) => p[0] + p[1] * x + p[2] * x * x;
const isX = (p) => p[0] === 0 && p[1] === 1 && p[2] === 0;
function written(p, letter) {
  let text = "";
  for (const power of [2, 1, 0]) {
    const value = p[power];
    if (value === 0) continue;
    const size = Math.abs(value), name = power === 0 ? "" : power === 1 ? letter : `${letter}²`;
    text += text ? (value < 0 ? " − " : " + ") : value < 0 ? "−" : "";
    text += power > 0 && size === 1 ? name : shown(size) + name;
  }
  return text || "0";
}

const isDigits = (token) => /^\d/.test(token);
/** Reads "2(x + 1) - 3^2" the way it's worked out: brackets, powers, × and ÷, + and −. */
function read(text) {
  const tokens = matches("\\d+(?:\\.\\d+)?|sqrt|[a-z]|[-+*/^()]|\\S", text).map((m) => m[0].toLowerCase());
  if (!tokens.length || tokens.some((t) => t.length === 1 && !/[0-9a-z\-+*/^()]/.test(t))) return null;
  let place = 0, dividedByZero = false;
  const next = () => tokens[place];
  function terms() {
    let value = factors();
    while (value && (next() === "+" || next() === "-")) {
      const sign = tokens[place++];
      const other = factors();
      if (!other) return null;
      value = sign === "+" ? plus(value, other) : minus(value, other);
    }
    return value;
  }
  function factors() {
    let value = signed();
    while (value && next() !== undefined && !["+", "-", ")", "^"].includes(next())) {
      const sign = next();
      if (sign === "*" || sign === "/") place += 1;       // otherwise 2x or 2(x + 1), but never "2 3"
      else if (isDigits(sign)) return null;
      const other = signed();
      if (!other) return null;
      if (sign === "/") {
        if (!isNumber(other)) return null;
        if (other[0] === 0) { dividedByZero = true; return null; }
        value = value.map((n) => n / other[0]);
      } else value = times(value, other);
    }
    return value;
  }
  function signed() {
    if (next() === "-") { place += 1; const value = signed(); return value && minus(number(0), value); }
    if (next() === "+") { place += 1; return signed(); }
    return power();
  }
  function power() {
    const base = single();
    if (!base || next() !== "^") return base;
    place += 1;
    const exponent = signed();
    if (!exponent || !isNumber(exponent)) return null;
    if (isNumber(base)) { const value = base[0] ** exponent[0]; return Number.isFinite(value) ? number(value) : null; }
    return exponent[0] === 1 ? base : exponent[0] === 2 ? times(base, base) : null;
  }
  function single() {
    const token = tokens[place++];
    if (token === undefined) return null;
    if (isDigits(token)) return number(Number(token));
    if (token === "(") {
      const value = terms();
      if (!value || next() !== ")") return null;
      place += 1;
      return value;
    }
    if (token === "sqrt") {
      const value = single();
      return value && isNumber(value) && value[0] >= 0 ? number(Math.sqrt(value[0])) : null;
    }
    return /[a-z]/.test(token) ? X : null;
  }
  const value = terms();
  return { value: value && next() === undefined ? value : null, dividedByZero };
}

const WORDS = [["square root of", "sqrt"], ["divided by", "/"], ["multiplied by", "*"], ["to the power of", "^"], ["plus", "+"], ["minus", "-"], ["times", "*"],
  ["over", "/"], ["squared", "^2"], ["cubed", "^3"], ["equals", "="]];
const START = "(^|[^\\p{L}\\p{N}_])", END = "(?![\\p{L}\\p{N}_])";
const UNKNOWN = new RegExp(`${START}(?:for|find|value of|is|mennyi az?|mennyi)\\s+[a-z]${END}(?=\\s*(?:[:,.?]|if|when|in|ha|$|\\s))(?!\\s*[-+*/^=(])`, "giu");
const ASKING = new RegExp(`${START}(?:what's|what|whats|explain|show|working|steps|step|by|with|then|is|are|how|much|many|calculate|compute|evaluate|work|out|solve|please|can|could|you|the|answer|result|of|to|for|me|find|if|when|value|equation|sum|mennyi|szamold|számold|szamitsd|számítsd|ki|oldd|meg|az|egyenlet|egyenletet|ha|kerlek|kérlek)${END}`, "giu");
/** Only the sum is left: "what is", "solve" and "please" are taken away. */
function bare(text) {
  let t = ` ${text.toLowerCase()} `;
  for (const [words, sign] of WORDS) t = t.replaceAll(` ${words} `, ` ${sign} `);
  return t.replace(/(\d)\s*x\s*(?=\d)/gi, "$1 * ")
    .replace(UNKNOWN, "$1 ").replace(ASKING, "$1 ")
    .replace(/(^|[^\d.])(\d{1,3}) (\d{3})(?![\d.])/g, "$1$2$3")      // 12 000 is one number
    .replace(/^[\s:,.]+|[\s?!.,:]+$/g, "").trim();
}

function sum(text) {
  const s = bare(text).replace(/\s*=\s*$/, "");
  // a pair of years isn't a subtraction
  if (s.length > 120 || !count("[-+*/^]|sqrt", s) || !/\d/.test(s) || /^\d{4}\s*[-/]\s*\d{2,4}$/.test(s) || /^-?\s*[\d.]+$/.test(s)
    || !/^[\d\s.+*/^()-]*(?:sqrt[\d\s.+*/^()-]*)*$/i.test(s)) return null;
  const result = read(s);
  if (!result) return null;
  if (!result.value) return result.dividedByZero ? "You can’t divide by zero: there’s no number that gives the answer." : null;
  let pretty = s;
  for (const [sign, nice] of [["^2", "²"], ["^3", "³"], ["*", " × "], ["/", " ÷ "], ["+", " + "], ["-", " − "], ["sqrt", "√"]]) pretty = pretty.replaceAll(sign, nice);
  pretty = pretty.replace(/\s+/g, " ").replace(/√\s+/g, "√").replaceAll("( ", "(").replaceAll(" )", ")").trim();
  const mixes = count("[*/]", s) > 0 && count("\\d\\s*[-+]|\\)\\s*[-+]", s) > 0;
  return `${pretty} = **${shown(result.value[0])}**${mixes ? "\n\nThe order: brackets first, then powers, then × and ÷, and + and − last." : ""}`;
}

const numbered = (lines) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
function equation(text) {
  const sides = bare(text).split("=");
  if (sides.length !== 2) return null;
  // one unknown; "F = ma" is a formula, not an equation to solve
  const letters = new Set(sides.join(" ").replaceAll("sqrt", " ").match(/[a-z]/gi) || []);
  if (letters.size !== 1) return null;
  const [letter] = letters;
  const a = read(sides[0])?.value, b = read(sides[1])?.value;
  if (!a || !b) return null;
  // "x = 5" is an answer already
  if ((isX(a) && isNumber(b)) || (isX(b) && isNumber(a))) return null;

  const lines = [`${written(a, letter)} = ${written(b, letter)}`];
  const all = minus(a, b);
  if (all[2] !== 0) return quadratic(all, letter, lines[0]);
  const step = (value, name) => `${value > 0 ? "Take" : "Add"} ${name} ${value > 0 ? "from" : "to"} both sides`;
  if (all[1] === 0) {
    return all[0] === 0 ? `${lines[0]}\n\nBoth sides are the same, so it’s true for **every ${letter}**.`
      : `${lines[0]}\n\nThe ${letter} disappears and what’s left isn’t true, so there’s **no solution**.`;
  }
  let l = a, r = b;
  if (r[1] !== 0) {
    const moved = [0, r[1], 0];
    l = minus(l, moved); r = minus(r, moved);
    lines.push(`${step(moved[1], written([0, Math.abs(moved[1]), 0], letter))}: ${written(l, letter)} = ${written(r, letter)}`);
  }
  if (l[0] !== 0) {
    const moved = number(l[0]);
    l = minus(l, moved); r = minus(r, moved);
    lines.push(`${step(moved[0], shown(Math.abs(moved[0])))}: ${written(l, letter)} = ${written(r, letter)}`);
  }
  const x = r[0] / l[1];
  if (l[1] !== 1) lines.push(`Divide both sides by ${shown(l[1])}: ${letter} = ${shown(x)}`);
  return `${numbered(lines)}\n\n**${letter} = ${shown(x)}**\n\nCheck: the left side gives ${shown(at(a, x))}, and so does the right.`;
}

function quadratic(p, letter, start) {
  const [c, b, a] = p, d = b * b - 4 * a * c;
  const zero = `${written(p, letter)} = 0`;
  const lines = start === zero ? [] : [`Bring everything to one side: ${zero}`];
  lines.push(`Read the numbers off: a = ${shown(a)}, b = ${shown(b)}, c = ${shown(c)}`);
  lines.push(`b² − 4ac = ${shown(b * b)} − ${a * c < 0 ? `(${shown(4 * a * c)})` : shown(4 * a * c)} = ${shown(d)}`);
  if (d < 0) return `${numbered(lines)}\n\nYou can’t take the square root of a negative number, so there’s **no real solution**.`;
  lines.push(`${letter} = (−b ± √${shown(d)}) ÷ 2a = (${shown(-b)} ± ${shown(Math.sqrt(d))}) ÷ ${shown(2 * a)}`);
  const one = (-b - Math.sqrt(d)) / (2 * a), two = (-b + Math.sqrt(d)) / (2 * a);
  return `${numbered(lines)}\n\n${d === 0 ? `**${letter} = ${shown(one)}**, and it’s the only one.` : `**${letter} = ${shown(Math.min(one, two))}** or **${letter} = ${shown(Math.max(one, two))}**`}`;
}

// ---------- units ----------
// the longer ones first: "m/s^2" before "m/s" before "m"
const UNITS = [
  ["m/s\\^?2|metres? per second squared|meters? per second squared", "acceleration", 1, "m/s²"],
  ["km/h|kph|kilomet(?:re|er)s? per hour", "speed", 1 / 3.6, "km/h"],
  ["m/s|met(?:re|er)s? per second", "speed", 1, "m/s"],
  ["kg/m\\^?3", "density", 1, "kg/m³"],
  ["g/cm\\^?3", "density", 1000, "g/cm³"],
  ["cm\\^?2", "area", 0.0001, "cm²"],
  ["m\\^?2|square met(?:re|er)s?", "area", 1, "m²"],
  ["cm\\^?3|ml", "volume", 0.000001, "cm³"],
  ["m\\^?3|cubic met(?:re|er)s?", "volume", 1, "m³"],
  ["lit(?:re|er)s?|l", "volume", 0.001, "l"],
  ["kg|kilograms?|kilos?", "mass", 1, "kg"],
  ["tonnes?|tons?", "mass", 1000, "t"],
  ["g|grams?", "mass", 0.001, "g"],
  ["km|kilomet(?:re|er)s?", "distance", 1000, "km"],
  ["cm|centimet(?:re|er)s?", "distance", 0.01, "cm"],
  ["mm|millimet(?:re|er)s?", "distance", 0.001, "mm"],
  ["met(?:re|er)s?|m", "distance", 1, "m"],
  ["hours?|h|ora|óra", "time", 3600, "h"],
  ["minutes?|mins?|perc", "time", 60, "min"],
  ["seconds?|secs?|s|masodperc|másodperc", "time", 1, "s"],
  ["kN", "force", 1000, "kN"],
  ["N|newtons?", "force", 1, "N"],
  ["kJ|kilojoules?", "energy", 1000, "kJ"],
  ["J|joules?", "energy", 1, "J"],
  ["kW|kilowatts?", "power", 1000, "kW"],
  ["W|watts?", "power", 1, "W"],
  ["V|volts?", "voltage", 1, "V"],
  ["mA|milliamps?", "current", 0.001, "mA"],
  ["A|amps?|amperes?", "current", 1, "A"],
  ["Ω|Ω|ohms?|Ohms?", "resistance", 1, "Ω"],
  ["kPa|kilopascals?", "pressure", 1000, "kPa"],
  ["Pa|pascals?", "pressure", 1, "Pa"],
].map(([names, quantity, factor, symbol]) => ({ names, quantity, factor, symbol }));
const ANY_UNIT = `(${UNITS.map((u) => u.names).join("|")})(?![A-Za-z0-9^/])`;
const unitOf = (text) => UNITS.find((u) => new RegExp(`^(?:${u.names})$`).test(text)) || null;

function conversion(text) {
  let amount, from, to;
  let found = matches(`${NUMBER}\\s*${ANY_UNIT}\\s*(?:to|in|into|as|=|is how many)\\s+${ANY_UNIT}`, text, { exactCase: true })[0];
  if (found) [amount, from, to] = [Number(found[1]), unitOf(found[2]), unitOf(found[3])];
  else {
    found = matches(`[Hh]ow many\\s+${ANY_UNIT}\\s+(?:are\\s+)?(?:there\\s+)?(?:is\\s+)?in\\s+(?:an?\\s+|one\\s+)?${NUMBER}?\\s*${ANY_UNIT}`, text, { exactCase: true })[0];
    if (found) [amount, from, to] = [found[2] ? Number(found[2]) : 1, unitOf(found[3]), unitOf(found[1])];
  }
  if (!found || !from || !to || from.quantity !== to.quantity || from.symbol === to.symbol) return null;
  const rate = from.factor / to.factor;
  const how = rate >= 1 ? `1 ${from.symbol} is ${shown(rate)} ${to.symbol}, so multiply by ${shown(rate)}.` : `1 ${to.symbol} is ${shown(1 / rate)} ${from.symbol}, so divide by ${shown(1 / rate)}.`;
  return `${shown(amount)} ${from.symbol} = **${shown(amount * rate)} ${to.symbol}**\n\n${how}`;
}

// ---------- physics ----------
// what a question calls each quantity, in English and Hungarian
const QUANTITIES = [
  { name: "kinetic energy", symbol: "Eₖ", unit: "J", words: ["kinetic energy", "mozgasi energia", "mozgasi energiaja"] },
  { name: "potential energy", symbol: "Eₚ", unit: "J", words: ["potential energy", "helyzeti energia", "helyzeti energiaja"] },
  { name: "momentum", symbol: "p", unit: "kg·m/s", words: ["momentum", "lendulet", "lendulete"] },
  { name: "weight", symbol: "W", unit: "N", words: ["weight", "weigh", "suly", "sulya"] },
  { name: "acceleration", symbol: "a", unit: "m/s²", words: ["acceleration", "gyorsulas", "gyorsulasa", "gyorsulasat"] },
  { name: "force", symbol: "F", unit: "N", words: ["force", "ero", "erot", "ereje", "erore"] },
  { name: "pressure", symbol: "p", unit: "Pa", words: ["pressure", "nyomas", "nyomasa"] },
  { name: "density", symbol: "ρ", unit: "kg/m³", words: ["density", "suruseg", "surusege"] },
  { name: "mass", symbol: "m", unit: "kg", words: ["mass", "how heavy", "tomeg", "tomege", "tomeget"] },
  { name: "speed", symbol: "v", unit: "m/s", words: ["speed", "velocity", "how fast", "sebesseg", "sebessege", "sebesseget", "milyen gyors", "milyen gyorsan"] },
  { name: "distance", symbol: "d", unit: "m", words: ["distance", "how far", "tavolsag", "milyen messze", "mekkora utat", "ut", "utat"] },
  { name: "time", symbol: "t", unit: "s", words: ["time", "how long", "mennyi ido", "ido", "mennyi ideig"] },
  { name: "voltage", symbol: "V", unit: "V", words: ["voltage", "potential difference", "feszultseg", "feszultsege"] },
  { name: "resistance", symbol: "R", unit: "Ω", words: ["resistance", "ellenallas", "ellenallasa"] },
  { name: "current", symbol: "I", unit: "A", words: ["current", "aramerosseg", "aram", "arama"] },
  { name: "power", symbol: "P", unit: "W", words: ["power", "teljesitmeny", "teljesitmenye"] },
  { name: "volume", symbol: "V", unit: "m³", words: ["volume", "terfogat", "terfogata"] },
  { name: "area", symbol: "A", unit: "m²", words: ["area", "felulet", "felulete"] },
  { name: "energy", symbol: "E", unit: "J", words: ["energy", "energia", "energiat", "work", "work done", "munka", "munkat"] },
];
const quantity = (name) => QUANTITIES.find((q) => q.name === name);

const GRAVITY = 9.8;
// $0 and $1 are where the two values go
const FORMULAS = [
  { target: "force", needs: ["mass", "acceleration"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "mass", needs: ["force", "acceleration"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "acceleration", needs: ["force", "mass"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "acceleration", needs: ["speed", "time"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "speed", needs: ["distance", "time"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "speed", needs: ["acceleration", "time"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "distance", needs: ["speed", "time"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "time", needs: ["distance", "speed"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "time", needs: ["speed", "acceleration"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "time", needs: ["energy", "power"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "momentum", needs: ["mass", "speed"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "kinetic energy", needs: ["mass", "speed"], written: "½ × $0 × $1²", value: (a, b) => 0.5 * a * b * b },
  { target: "potential energy", needs: ["mass", "distance"], written: "$0 × 9.8 × $1", value: (a, b) => a * GRAVITY * b },
  { target: "weight", needs: ["mass"], written: "$0 × 9.8", value: (a, b) => a * GRAVITY },
  { target: "energy", needs: ["force", "distance"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "energy", needs: ["power", "time"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "force", needs: ["energy", "distance"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "force", needs: ["pressure", "area"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "distance", needs: ["energy", "force"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "power", needs: ["energy", "time"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "power", needs: ["voltage", "current"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "voltage", needs: ["current", "resistance"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "current", needs: ["voltage", "resistance"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "current", needs: ["power", "voltage"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "resistance", needs: ["voltage", "current"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "pressure", needs: ["force", "area"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "density", needs: ["mass", "volume"], written: "$0 ÷ $1", value: (a, b) => a / b },
  { target: "mass", needs: ["density", "volume"], written: "$0 × $1", value: (a, b) => a * b },
  { target: "volume", needs: ["mass", "density"], written: "$0 ÷ $1", value: (a, b) => a / b },
];
const writtenFormula = (formula, values) => formula.written.replace("$0", () => values[0]).replace("$1", () => values[1]);

function physics(text) {
  const given = {};
  for (const found of matches(`${NUMBER}\\s*${ANY_UNIT}`, text, { exactCase: true })) {
    const value = Number(found[1]), unit = unitOf(found[2]);
    if (!unit) continue;
    const base = value * unit.factor, name = quantity(unit.quantity);
    const was = given[unit.quantity];
    if (was) {
      // "from 0 to 20 m/s": the change of speed counts
      if (unit.quantity === "speed") given.speed = { value: base - was.value, text: `${shown(base)} − ${shown(was.value)} = ${shown(base - was.value)} m/s` };
      continue;
    }
    const own = `${shown(value)} ${unit.symbol}`;
    given[unit.quantity] = { value: base, text: unit.symbol === name.unit ? own : `${own} = ${shown(base)} ${name.unit}` };
  }
  const from = matches(`from\\s+${NUMBER}\\s+to\\s+${NUMBER}\\s*(?:m/s|km/h)`, text)[0];
  if (from && given.speed && !given.speed.text.includes("−")) {
    const start = Number(from[1]) * (from[0].endsWith("km/h") ? 1 / 3.6 : 1), end = given.speed.value;
    given.speed = { value: end - start, text: start === 0 ? given.speed.text : `${shown(end)} − ${shown(start)} = ${shown(end - start)} m/s` };
  }
  if (!Object.keys(given).length) return null;

  const words = flatOf(text);
  for (const target of QUANTITIES) {
    if (given[target.name] || !hasWords(target.words, words)) continue;
    const formula = FORMULAS.find((f) => f.target === target.name && f.needs.every((n) => given[n]));
    if (!formula) continue;
    const needs = formula.needs.map(quantity), values = formula.needs.map((n) => given[n]);
    const result = formula.value(values[0].value, values[1]?.value ?? 0);
    if (!Number.isFinite(result)) return null;
    const known = needs.map((n, i) => `${n.symbol} = ${values[i].text}`).join(", ");
    // asked in kilometres, so say it that way too
    const road = target.name === "speed" && known.includes("km") ? ` (${shown(result * 3.6)} km/h)` : "";
    return `**${target.symbol} = ${writtenFormula(formula, needs.map((n) => n.symbol))}**\n\n`
      + `1. What you know: ${known}\n`
      + `2. Put the numbers in: ${target.symbol} = ${writtenFormula(formula, values.map((v) => shown(v.value)))}\n`
      + `3. **${target.symbol} = ${shown(result)} ${target.unit}**${road}`;
  }
  return null;
}

/** "What is force measured in?" */
export function unitFor(text) {
  const words = flatOf(text);
  const target = QUANTITIES.find((q) => hasWords(q.words, words));
  return target ? `${target.name.slice(0, 1).toUpperCase() + target.name.slice(1)} is measured in **${target.unit}**.` : null;
}

/** "What's the formula for force?": every way to get it. */
export function formulaFor(text, ways = 3) {
  const words = flatOf(text);
  const target = QUANTITIES.find((q) => hasWords(q.words, words));
  const own = target ? FORMULAS.filter((f) => f.target === target.name) : [];
  if (!own.length) return null;
  const lines = own.slice(0, ways).map((way) => {
    const needs = way.needs.map(quantity);
    return `- **${target.symbol} = ${writtenFormula(way, needs.map((n) => n.symbol))}** (${needs.map((n) => `${n.symbol} is the ${n.name} in ${n.unit}`).join(", ")})`;
  });
  return `**${target.symbol}** is the ${target.name}, in ${target.unit}.\n\n${lines.join("\n")}`;
}
