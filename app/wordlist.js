// Words from a photo or a document, like WordListReader and WordDocument in
// the app: "el perro – the dog", a two-column list or a table becomes word
// pairs. PDFs, Word documents, text and table files are read right here, in
// the browser. Nothing is uploaded.
import { normalized } from "./engine.js";

// ---------- the pairs in a page ----------
const MARK = /^\s*(?:[•·▪◦*☐☑✓]|[-–—](?=\s)|\(?\d{1,3}[.)])\s*/u;
const SEPARATOR = /\s+(?:[-–—=:→]|->|=>)\s+|\s*[–—=→]\s*|:\s+|;\s*|\s{2,}/gu;
const SOUND = /\s*(?:\[[^\]]*\]|\/[^/]+\/)\s*/gu;
// the first row of a table names the columns, it isn't a word
const HEADINGS = new Set(("spanish english german french hungarian espanol ingles deutsch englisch francais anglais "
  + "magyar angol nemet spanyol francia magyarul angolul nemetul spanyolul franciaul word words meaning term definition "
  + "translation szo szavak jelentes forditas").split(" "));

// "Unit 4 – Food" is the title of the list
const TITLE = /^\p{L}+\.?\s*\d+$/u;

const hasLetters = (t) => /\p{L}/u.test(t);
const clean = (t) => t.replace(MARK, "").trim();
const tidy = (t) => t.replace(SOUND, " ").replace(/^[\s.,;:\-–—=]+|[\s.,;:\-–—=]+$/gu, "");
const isWord = (t) => hasLetters(t) && t.length <= 48 && t.split(" ").filter(Boolean).length <= 6;

function pair(term, meaning) {
  const p = { term: tidy(term), meaning: tidy(meaning) };
  return isWord(p.term) && isWord(p.meaning) && !TITLE.test(p.term) ? p : null;
}
// "el perro – the dog" cut at its first separator
function split(text) {
  for (const m of text.matchAll(SEPARATOR)) {
    const p = pair(text.slice(0, m.index), text.slice(m.index + m[0].length));
    if (p) return p;
  }
  return null;
}
function pairsInLine(line) {
  const cells = line.split("\t").map(clean).filter(hasLetters);
  if (cells.length <= 1) return cells.map(split).filter(Boolean);
  // two lists next to each other, each with its own dashes
  const written = cells.map(split).filter(Boolean);
  if (written.length === cells.length) return written;
  // a table: word, meaning, word, meaning; a lone third column is a note
  const found = [];
  for (let i = 0; i + 1 < cells.length; i += 2) found.push(pair(cells[i], cells[i + 1]));
  return found.filter(Boolean);
}
// each word once, without the names of the columns
function unique(pairs) {
  const seen = new Set();
  return pairs.filter((p) => {
    const term = normalized(p.term);
    if ((HEADINGS.has(term) && HEADINGS.has(normalized(p.meaning))) || seen.has(term)) return false;
    seen.add(term);
    return true;
  });
}
/** Every word pair in the lines, in order, each word once. Columns are kept apart by tabs. */
export const pairsIn = (lines) => unique(lines.flatMap(pairsInLine));

// ---------- which side is the language being learned ----------
const CUES = {
  es: /(?:^|\s)(?:el|la|los|las|un|una|y|de|ser|estar)(?=\s|$)|[ñ¿¡]|(?:ar|er|ir|ción|dad)(?=\s|$)/gu,
  de: /(?:^|\s)(?:der|die|das|ein|eine|und|sich|zu)(?=\s|$)|[ßäöü]|(?:en|ung|heit|keit)(?=\s|$)/gu,
  fr: /(?:^|\s)(?:le|la|les|un|une|des|et|de|être)(?=\s|$)|(?:^|\s)[ld][’']|[çœèêàù]|(?:er|oir|tion|eau)(?=\s|$)/gu,
  en: /(?:^|\s)(?:the|to|a|an|of|and|be|my)(?=\s|$)|(?:ing|ness|ght|th|ck)(?=\s|$)/gu,
  hu: /(?:^|\s)(?:a|az|egy|és|valaki|valami)(?=\s|$)|[őűáé]|(?:ni|ság|ség)(?=\s|$)/gu,
};
// how much of the side looks like that language, 0 to 1
const likeness = (id, texts) => texts.filter((t) => t.toLowerCase().match(CUES[id])).length / Math.max(texts.length, 1);
const fit = (course, pairs) => {
  const terms = pairs.map((p) => p.term), meanings = pairs.map((p) => p.meaning);
  const others = course.id === "en" ? ["hu"] : ["en", "hu"];
  const other = (texts) => Math.max(...others.map((id) => likeness(id, texts)));
  return likeness(course.id, terms) + other(meanings) - likeness(course.id, meanings) - other(terms);
};
export const swapped = (pairs) => pairs.map((p) => ({ term: p.meaning, meaning: p.term }));

// A list that lost its columns on the way: a word, its meaning on the next
// line, or first all the words and then all the meanings.
function loosePairs(lines, course) {
  const parts = lines.length % 2 ? lines.slice(1) : lines;   // a title on top
  if (parts.length < 4) return [];
  const half = parts.length / 2;
  const nextLine = [], twoBlocks = [];
  for (let i = 0; i < half; i++) {
    nextLine.push({ term: parts[2 * i], meaning: parts[2 * i + 1] });
    twoBlocks.push({ term: parts[i], meaning: parts[half + i] });
  }
  const [best] = [nextLine, twoBlocks, swapped(nextLine), swapped(twoBlocks)]
    .map((words) => ({ words, fit: fit(course, words) })).sort((a, b) => b.fit - a.fit);
  return best.fit > 0.5 ? best.words : [];
}

/** The words of a page, the one being learned first. */
export function wordsIn(lines, course) {
  const written = lines.map(pairsInLine);
  const all = written.flat();
  const backwards = all.length > 0 && fit(course, all) < -0.2;
  // rows without a pair in them may be a table that fell apart
  const found = [];
  let loose = [];
  lines.forEach((line, i) => {
    const text = tidy(clean(line));
    if (!written[i].length && (!text || isWord(text))) { if (text) loose.push(text); return; }
    found.push(...loosePairs(loose, course), ...(backwards ? swapped(written[i]) : written[i]));
    loose = [];
  });
  return unique([...found, ...loosePairs(loose, course)]);
}

// ---------- documents ----------
const MAX_BYTES = 30_000_000;
const PAGE_LIMIT = 12;

/** The lines of a file, or null when it can't be read as text. */
export async function documentLines(file, { pages = PAGE_LIMIT } = {}) {
  const type = (file.name.split(".").pop() || "").toLowerCase();
  if (file.size > MAX_BYTES) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (type === "pdf" || latin(bytes.subarray(0, 5)) === "%PDF-") return pdfLines(bytes, pages);
  if (type === "docx") return wordLines(bytes);
  if (type === "rtf") return rtfLines(latin(bytes));
  const lines = decoded(bytes).split(/\r\n|\r|\n/);
  return type === "csv" ? lines.map(csvColumns) : lines;
}

function decoded(bytes) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { /* not UTF-8 */ }
  const utf16 = (bytes[0] === 0xff && bytes[1] === 0xfe) ? "utf-16le" : (bytes[0] === 0xfe && bytes[1] === 0xff) ? "utf-16be" : null;
  // an old Windows file with Hungarian letters isn't UTF-8
  return new TextDecoder(utf16 || "windows-1250").decode(bytes);
}

// `"el perro","the dog"` or `el perro;the dog` → columns with a tab between
export function csvColumns(line) {
  // the first one outside quotes: a meaning can have the other in it
  const separator = /[;,]/.exec(line.replace(/"[^"]*"/g, ""))?.[0] || ",";
  let quoted = false, out = "";
  for (const c of line) {
    if (c === '"') quoted = !quoted;
    else out += c === separator && !quoted ? "\t" : c;
  }
  return out;
}

const CHARSETS = { 0: "windows-1252", 2: "windows-1252", 77: "macintosh", 161: "windows-1253", 162: "windows-1254", 186: "windows-1257", 204: "windows-1251", 238: "windows-1250" };
function rtfLines(rtf) {
  // which letters a code means depends on the font it's written in
  const usual = decoderFor(`windows-${/\\ansicpg(\d+)/.exec(rtf)?.[1] || 1252}`);
  const fonts = new Map([...rtf.matchAll(/\\f(\d+)(?:\\(?!f\d)[a-z]+\d*)*?\\fcharset(\d+)/g)].map((m) => [m[1], decoderFor(CHARSETS[m[2]])]));
  let font = usual;
  return rtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|\*)[^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*\}/g, "")
    .replace(/\\\r?\n/g, "\\par ")
    .replace(/\r?\n/g, "")
    .replace(/\\u(-?\d+) ?(?:\\'[0-9a-f]{2}|\?)?/gi, (_, n) => String.fromCharCode((Number(n) + 65536) % 65536))
    .replace(/\\f(\d+) ?|\\'([0-9a-f]{2})/gi, (_, f, h) => {
      if (h === undefined) { font = fonts.get(f) || usual; return ""; }
      return font.decode(new Uint8Array([parseInt(h, 16)]));
    })
    .replace(/\\(?:par|row|line)(?![a-z])\s?/g, "\n").replace(/\\(?:cell|tab)(?![a-z])\s?/g, "\t")
    .replace(/\\[a-z]+-?\d* ?/gi, "").replace(/[{}]/g, "")
    .split("\n");
}
function decoderFor(name) {
  try { return new TextDecoder(name || "windows-1252"); } catch { return new TextDecoder("windows-1252"); }
}

async function unpacked(bytes, format) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  const reader = stream.getReader();
  const parts = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) break;
      parts.push(value);
    }
  } catch { /* some PDFs end their streams carelessly: what came out is fine */ }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
}

// ---------- Word (.docx): a zip with the page as XML inside ----------
async function wordLines(bytes) {
  const xml = await zipEntry(bytes, "word/document.xml");
  return xml ? wordXmlLines(new TextDecoder().decode(xml)) : null;
}
export function wordXmlLines(xml) {
  const lines = [];
  let cells = [], text = "", inCell = false;
  const plain = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<(w:tab|w:br|w:tc|\/w:tc|\/w:tr|\/w:p)(?:\s[^>]*)?\/?>/g)) {
    if (m[2] === undefined) { text += plain(m[1]); continue; }
    if (m[2] === "w:tab") text += inCell ? " " : "\t";
    else if (m[2] === "w:tc") { inCell = true; text = ""; }
    else if (m[2] === "/w:tc") { cells.push(text.trim()); text = ""; inCell = false; }
    else if (m[2] === "/w:tr") { lines.push(cells.join("\t")); cells = []; }
    else if (inCell) text += " ";
    else { lines.push(text); text = ""; }
  }
  if (text) lines.push(text);
  return lines.filter((l) => l.trim());
}
// one file out of the zip, found through the list at the zip's end
async function zipEntry(bytes, name) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) return null;
    let at = view.getUint32(end + 16, true);
    for (let left = view.getUint16(end + 10, true); left > 0 && view.getUint32(at, true) === 0x02014b50; left--) {
      const packed = view.getUint32(at + 20, true), nameLength = view.getUint16(at + 28, true);
      if (new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)) === name) {
        const header = view.getUint32(at + 42, true);
        const start = header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true);
        const content = bytes.subarray(start, start + packed);
        return view.getUint16(at + 10, true) === 0 ? content : unpacked(content, "deflate-raw");
      }
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
  } catch { /* not a zip */ }
  return null;
}

// ---------- PDF: the text it was written with ----------
function latin(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return out;
}
const bytesOf = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));

class Name { constructor(name) { this.name = name; } }
class Ref { constructor(id) { this.id = id; } }
class Word { constructor(word) { this.word = word; } }
const SPACE = /[\s\0]/, BREAK = /[\s\0()<>[\]{}/%]/;

// reads one PDF value after another: numbers, names, strings, arrays, dictionaries
class Tokens {
  constructor(text, at = 0) { this.text = text; this.at = at; }
  skip() {
    for (;;) {
      while (this.at < this.text.length && SPACE.test(this.text[this.at])) this.at++;
      if (this.text[this.at] !== "%") return;
      while (this.at < this.text.length && !/[\r\n]/.test(this.text[this.at])) this.at++;
    }
  }
  next() {
    this.skip();
    const s = this.text;
    if (this.at >= s.length) return undefined;
    const c = s[this.at];
    if (c === "(") return this.string();
    if (c === "/") {
      let end = this.at + 1;
      while (end < s.length && !BREAK.test(s[end])) end++;
      const name = s.slice(this.at + 1, end).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
      this.at = end;
      return new Name(name);
    }
    if (c === "<" && s[this.at + 1] === "<") {
      this.at += 2;
      const dict = {};
      for (;;) {
        const key = this.next();
        if (key === undefined || (key instanceof Word && key.word === ">>")) return dict;
        if (key instanceof Name) dict[key.name] = this.value(">>");
      }
    }
    if (c === "<") {
      const end = s.indexOf(">", this.at);
      let hex = s.slice(this.at + 1, end < 0 ? s.length : end).replace(/[^0-9a-f]/gi, "");
      if (hex.length % 2) hex += "0";
      this.at = end < 0 ? s.length : end + 1;
      return hex.replace(/../g, (h) => String.fromCharCode(parseInt(h, 16)));
    }
    if (c === "[") {
      this.at++;
      const list = [];
      for (;;) {
        const item = this.next();
        if (item === undefined || (item instanceof Word && item.word === "]")) return list;
        if (item instanceof Word && item.word === "R") { list.pop(); list.push(new Ref(list.pop())); } else list.push(item);
      }
    }
    if (c === ">" && s[this.at + 1] === ">") { this.at += 2; return new Word(">>"); }
    if ("]>{})".includes(c)) { this.at++; return new Word(c); }
    let end = this.at;
    while (end < s.length && !BREAK.test(s[end])) end++;
    const word = s.slice(this.at, end);
    this.at = Math.max(end, this.at + 1);
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(word) ? Number(word) : new Word(word);
  }
  // a value that may be a reference: "12 0 R"
  value() {
    const first = this.next();
    if (typeof first !== "number") return first;
    const ref = /^[\s\0]+\d+[\s\0]+R(?![a-zA-Z])/.exec(this.text.slice(this.at, this.at + 24));
    if (!ref) return first;
    this.at += ref[0].length;
    return new Ref(first);
  }
  string() {
    const s = this.text;
    let depth = 1, out = "";
    this.at++;
    while (this.at < s.length) {
      let c = s[this.at++];
      if (c === "\\") {
        c = s[this.at++];
        if (/[0-7]/.test(c)) {
          let oct = c;
          while (oct.length < 3 && /[0-7]/.test(s[this.at])) oct += s[this.at++];
          out += String.fromCharCode(parseInt(oct, 8) & 255);
        } else if (c === "\r") { if (s[this.at] === "\n") this.at++; } else if (c !== "\n") out += { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" }[c] ?? c;
        continue;
      }
      if (c === "(") depth++;
      if (c === ")" && --depth === 0) break;
      out += c;
    }
    return out;
  }
}

async function pdfLines(bytes, pageLimit) {
  const text = latin(bytes);
  if (/\/Encrypt\s/.test(text)) return null;
  const objects = new Map();   // id → {value, start of its stream}
  for (const m of text.matchAll(/(?:^|[\s\0>])(\d+)[\s\0]+(\d+)[\s\0]+obj(?![a-z])/g)) {
    const tokens = new Tokens(text, m.index + m[0].length);
    const value = tokens.next();
    tokens.skip();
    let stream = null;
    if (text.startsWith("stream", tokens.at)) {
      stream = tokens.at + 6;
      if (text[stream] === "\r") stream++;
      if (text[stream] === "\n") stream++;
    }
    objects.set(Number(m[1]), { value, stream });
  }
  const get = (v) => (v instanceof Ref ? objects.get(v.id)?.value : v);
  async function streamOf(object) {
    if (!object || object.stream === null || object.stream === undefined) return "";
    const length = get(object.value.Length);
    let end = object.stream + (typeof length === "number" ? length : -1);
    if (!(end >= object.stream) || !/^[\s\0]*endstream/.test(text.slice(end, end + 20))) end = text.indexOf("endstream", object.stream);
    const raw = bytes.subarray(object.stream, end < 0 ? bytes.length : end);
    const filters = [get(object.value.Filter)].flat().filter(Boolean).map((f) => get(f).name);
    if (!filters.length) return latin(raw);
    return filters.length === 1 && filters[0] === "FlateDecode" ? latin(await unpacked(raw, "deflate")) : "";
  }

  // newer files pack their objects together
  for (const object of [...objects.values()]) {
    if (object.value?.Type?.name !== "ObjStm") continue;
    const packed = await streamOf(object);
    const list = new Tokens(packed);
    const places = [];
    for (let i = 0; i < object.value.N; i++) places.push([list.next(), list.next()]);
    for (const [id, offset] of places) if (!objects.get(id)) objects.set(id, { value: new Tokens(packed, object.value.First + offset).next(), stream: null });
  }

  // the pages, in order
  const pages = [];
  const visited = new Set();
  const walk = (ref, inherited) => {
    const node = get(ref);
    if (!node || visited.has(node) || pages.length >= pageLimit) return;
    visited.add(node);
    const resources = get(node.Resources) || inherited;
    if (node.Kids) for (const kid of get(node.Kids)) walk(kid, resources);
    else pages.push({ node, resources });
  };
  const root = [...objects.values()].find((o) => o.value?.Type?.name === "Catalog");
  if (root) walk(root.value.Pages, null);
  if (!pages.length) return null;

  const fonts = new Map();
  async function fontFor(ref) {
    const dict = get(ref);
    if (!dict) return null;
    if (!fonts.has(dict)) {
      const map = dict.ToUnicode instanceof Ref ? unicodeMap(await streamOf(objects.get(dict.ToUnicode.id))) : null;
      const encoding = get(dict.Encoding);
      const wide = dict.Subtype?.name === "Type0";
      const base = encoding instanceof Name ? encoding.name : get(encoding?.BaseEncoding)?.name;
      fonts.set(dict, { wide, map, names: differences(get(encoding?.Differences)), base: base === "MacRomanEncoding" ? MAC : WESTERN, width: wide ? wideWidths(dict, get) : simpleWidths(dict, get) });
    }
    return fonts.get(dict);
  }

  const lines = [];
  for (const { node, resources } of pages) {
    const parts = [node.Contents instanceof Ref && !Array.isArray(get(node.Contents)) ? node.Contents : get(node.Contents)].flat().filter((r) => r instanceof Ref);
    let content = "";
    for (const part of parts) content += `${await streamOf(objects.get(part.id))}\n`;
    const named = {};
    for (const [name, ref] of Object.entries(get(get(resources)?.Font) || {})) named[name] = await fontFor(ref);
    lines.push(...columns(runs(content, named)));
  }
  return lines;
}

// "<01> <0041>" tables: which letter each code stands for
function unicodeMap(cmap) {
  const map = new Map();
  const code = (h) => parseInt(h, 16);
  const letters = (h) => h.replace(/\s/g, "").replace(/.{1,4}/g, (u) => String.fromCharCode(parseInt(u, 16)));
  for (const block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1].matchAll(/<([^>]*)>\s*<([^>]*)>/g)) map.set(code(m[1]), letters(m[2]));
  }
  for (const block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1].matchAll(/<([^>]*)>\s*<([^>]*)>\s*(?:<([^>]*)>|\[([^\]]*)\])/g)) {
      const from = code(m[1]), to = Math.min(code(m[2]), from + 65535);
      const list = m[4] ? [...m[4].matchAll(/<([^>]*)>/g)].map((x) => letters(x[1])) : null;
      const base = m[3] ? letters(m[3]) : "";
      for (let c = from; c <= to; c++) {
        map.set(c, list ? list[c - from] ?? "" : base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + c - from));
      }
    }
  }
  return map;
}
// accented letters by their PDF names: "eacute", "ntilde"
const ACCENTS = { grave: "\u0300", acute: "\u0301", circumflex: "\u0302", tilde: "\u0303", dieresis: "\u0308", ring: "\u030a", cedilla: "\u0327", hungarumlaut: "\u030b" };
const GLYPHS = { space: " ", endash: "–", emdash: "—", hyphen: "-", equal: "=", colon: ":", semicolon: ";", comma: ",", period: ".", quoteright: "’", quotesingle: "'", germandbls: "ß", oe: "œ", ae: "æ", parenleft: "(", parenright: ")", slash: "/", questiondown: "¿", exclamdown: "¡" };
function differences(list) {
  const map = new Map();
  let code = 0;
  for (const item of list || []) {
    if (typeof item === "number") { code = item; continue; }
    const name = item?.name || "";
    const accent = /^([A-Za-z])([a-z]+)$/.exec(name);
    const letter = GLYPHS[name] ?? (name.length === 1 ? name : /^uni[0-9A-F]{4}$/.test(name) ? String.fromCharCode(parseInt(name.slice(3), 16))
      : accent && ACCENTS[accent[2]] ? (accent[1] + ACCENTS[accent[2]]).normalize("NFC") : null);
    if (letter) map.set(code, letter);
    code++;
  }
  return map;
}
// how wide each code is, in thousandths of the letter size
function simpleWidths(dict, get) {
  const first = get(dict.FirstChar) || 0, list = (get(dict.Widths) || []).map(get);
  return (code) => list[code - first] || 500;
}
function wideWidths(dict, get) {
  const font = get((get(dict.DescendantFonts) || [])[0]) || {};
  const list = get(font.W) || [], usual = get(font.DW) ?? 1000, map = new Map();
  for (let i = 0; i < list.length;) {
    const from = get(list[i]), next = get(list[i + 1]);
    if (Array.isArray(next)) { next.forEach((w, n) => map.set(from + n, get(w))); i += 2; } else {
      for (let c = from; c <= Math.min(next, from + 65535); c++) map.set(c, get(list[i + 2]));
      i += 3;
    }
  }
  return (code) => map.get(code) ?? usual;
}
const WESTERN = new TextDecoder("windows-1252"), MAC = new TextDecoder("macintosh");
function letters(string, font) {
  let text = "", width = 0;
  if (font?.wide) {
    for (let i = 0; i + 1 < string.length; i += 2) {
      const code = (string.charCodeAt(i) << 8) | string.charCodeAt(i + 1);
      text += font.map?.get(code) ?? "";
      width += font.width(code);
    }
  } else {
    for (const c of string) {
      const code = c.charCodeAt(0);
      text += font?.map?.get(code) ?? font?.names.get(code) ?? (font?.base || WESTERN).decode(bytesOf(c));
      width += font ? font.width(code) : 500;
    }
  }
  return { text: text.replace(/[\ufb00-\ufb06]/g, (l) => l.normalize("NFKC")), width: width / 1000 };
}

// the pieces of text on a page and where each one stands
function runs(content, fonts) {
  const found = [];
  const times = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  const start = [1, 0, 0, 1, 0, 0];
  let page = start, line = start, at = start, size = 12, leading = 0, font = null;
  const saved = [];
  const tokens = new Tokens(content);
  let args = [];
  const show = (string) => {
    const { text, width } = letters(string, font);
    const place = times(at, page);
    const height = Math.abs(size) * Math.hypot(place[2], place[3]);
    if (text) found.push({ text, x: place[4], y: place[5], width: width * Math.abs(size) * Math.hypot(place[0], place[1]), height });
    at = times([1, 0, 0, 1, width * size, 0], at);
  };
  const down = (x, y) => { line = times([1, 0, 0, 1, x, y], line); at = line; };
  for (let t = tokens.next(); t !== undefined; t = tokens.next()) {
    if (!(t instanceof Word)) { args.push(t); continue; }
    switch (t.word) {
      case "q": saved.push([page, font, size, leading]); break;
      case "Q": if (saved.length) [page, font, size, leading] = saved.pop(); break;
      case "cm": if (args.length >= 6) page = times(args.slice(-6), page); break;
      case "BT": line = at = start; break;
      case "Tf": size = args[1] ?? size; font = fonts[args[0]?.name] || null; break;
      case "TL": leading = args[0]; break;
      case "Td": down(args[0], args[1]); break;
      case "TD": leading = -args[1]; down(args[0], args[1]); break;
      case "Tm": if (args.length >= 6) line = at = args.slice(-6); break;
      case "T*": down(0, -leading); break;
      case "Tj": show(args[0] ?? ""); break;
      case "'": down(0, -leading); show(args[0] ?? ""); break;
      case '"': down(0, -leading); show(args[2] ?? ""); break;
      case "TJ": {
        // letters pushed apart are one word, a big push is a space or a new column
        let piece = "";
        for (const item of args[0] || []) {
          if (typeof item === "string") { piece += item; continue; }
          if (item > -180) continue;
          if (piece) show(piece);
          piece = "";
          at = times([1, 0, 0, 1, (-item / 1000) * size, 0], at);
        }
        if (piece) show(piece);
        break;
      }
      case "BI": { const end = content.indexOf("EI", tokens.at); tokens.at = end < 0 ? content.length : end + 2; break; }
      default: break;
    }
    args = [];
  }
  return found;
}

// row by row from the top; a gap about as wide as the letters are tall is a new column
function columns(pieces) {
  const rows = [];
  for (const p of pieces.filter((x) => x.text.trim() || x.text === " ").sort((a, b) => b.y - a.y)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - p.y) < Math.min(row[0].height, p.height) * 0.5) row.push(p); else rows.push([p]);
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    let line = row[0].text;
    let end = row[0].x + row[0].width;
    for (const p of row.slice(1)) {
      const gap = p.x - end;
      if (p.text === " ") { line += " "; continue; }
      line += (gap > p.height * 0.8 ? "\t" : gap > p.height * 0.12 && !/\s$/.test(line) && !/^\s/.test(p.text) ? " " : "") + p.text;
      end = Math.max(end, p.x + p.width);
    }
    return line.replace(/ {2,}/g, " ").trim();
  }).filter(Boolean);
}
