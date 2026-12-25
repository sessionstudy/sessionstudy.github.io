// The text of the files students get: Word, PowerPoint, Excel, OpenDocument,
// EPUB and saved web pages, read on this device without any other app
// (OfficeFileText in the app, so both read a file the same way).
export const MAX_BYTES = 30 * 1024 * 1024;

export function decoded(bytes) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { /* not UTF-8 */ }
  const utf16 = (bytes[0] === 0xff && bytes[1] === 0xfe) ? "utf-16le" : (bytes[0] === 0xfe && bytes[1] === 0xff) ? "utf-16be" : null;
  // an old Windows file with Hungarian letters isn't UTF-8
  return new TextDecoder(utf16 || "windows-1250").decode(bytes);
}

export async function unpacked(bytes, format) {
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

// ---------- a zip: the files in it, in the order they were packed ----------
/** `{names, text(name), folder(path, prefix)}`, or null when it isn't a zip. */
export function openZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = new Map();
  try {
    // the list of files stands at the end of the zip
    let end = bytes.length - 22;
    const last = Math.max(0, bytes.length - 65557);
    while (end >= last && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < last) return null;
    let at = view.getUint32(end + 16, true);
    for (let left = view.getUint16(end + 10, true); left > 0 && view.getUint32(at, true) === 0x02014b50; left--) {
      const nameLength = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
      if (!entries.has(name)) entries.set(name, { method: view.getUint16(at + 10, true), packed: view.getUint32(at + 20, true), size: view.getUint32(at + 24, true), header: view.getUint32(at + 42, true) });
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
  } catch { return null; }
  if (!entries.size) return null;
  const names = [...entries.keys()];
  return {
    names,
    async text(name) {
      const e = entries.get(name);
      if (!e || e.size > MAX_BYTES) return null;
      try {
        const start = e.header + 30 + view.getUint16(e.header + 26, true) + view.getUint16(e.header + 28, true);
        const content = bytes.subarray(start, start + e.packed);
        return new TextDecoder().decode(e.method === 0 ? content : await unpacked(content, "deflate-raw"));
      } catch { return null; }
    },
    // slide2.xml before slide10.xml
    folder: (path, prefix) => names
      .filter((n) => n.startsWith(path + prefix) && n.endsWith(".xml"))
      .map((n) => [n, Number.parseInt(n.slice((path + prefix).length), 10)])
      .sort((a, b) => (Number.isNaN(a[1]) ? Infinity : a[1]) - (Number.isNaN(b[1]) ? Infinity : b[1]))
      .map(([n]) => n),
  };
}

// ---------- what the tags of a page mean, so one reader walks through all of them ----------
const set = (names = "") => new Set(names.split(" ").filter(Boolean));
const RULES = {
  slides: { text: set("a:t"), skipped: set(), line: set("a:p"), space: set("a:br a:tab"), cell: set("a:tc"), row: set("a:tr") },
  openDocument: {
    text: null, skipped: set("office:annotation text:tracked-changes text:sequence-decls office:styles office:automatic-styles office:scripts office:font-face-decls"),
    line: set("text:p text:h"), space: set("text:tab text:s text:line-break"), cell: set("table:table-cell"), row: set("table:table-row"),
  },
  web: {
    text: null, skipped: set("script style head nav noscript svg footer button select"),
    line: set("p div li h1 h2 h3 h4 h5 h6 br ul ol table section article header blockquote pre dt dd title"), space: set(), cell: set("td th"), row: set("tr"),
  },
};

const NAMED = [["&nbsp;", " "], ["&lt;", "<"], ["&gt;", ">"], ["&quot;", '"'], ["&apos;", "'"], ["&ndash;", "–"], ["&mdash;", "—"],
  ["&rsquo;", "’"], ["&lsquo;", "‘"], ["&ldquo;", "“"], ["&rdquo;", "”"], ["&hellip;", "…"], ["&times;", "×"], ["&amp;", "&"]];
export function unescaped(text) {
  if (!text.includes("&")) return text;
  const numbered = text.replace(/&#(x?)([0-9a-f]+);/gi, (whole, x, digits) => {
    try { return String.fromCodePoint(Number.parseInt(digits, x ? 16 : 10)); } catch { return whole; }
  });
  return NAMED.reduce((t, [name, sign]) => t.replaceAll(name, sign), numbered);
}
const squeezed = (text) => text.split(/\s+/).filter(Boolean).join(" ");

/** The lines of a page. */
export function markupLines(markup, rules, limit = Infinity) {
  const lines = [];
  let cells = [], text = "", length = 0, skipping = null, skipDepth = 0, reading = 0, inCell = false;
  const endLine = () => {
    const clean = squeezed(text);
    text = "";
    if (clean) { lines.push(clean); length += clean.length + 1; }
  };
  for (const m of markup.matchAll(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[!?][^>]*>|<(\/?)([A-Za-z][\w:.-]*)[^>]*?(\/?)>|([^<]+)/g)) {
    if (m[4] !== undefined) {
      if (!skipping && (!rules.text || reading > 0)) text += unescaped(m[4]);
      continue;
    }
    if (m[2] === undefined) continue;
    const tag = m[2].toLowerCase(), closes = m[1] !== "", isEmpty = m[3] !== "";
    if (skipping) {
      if (tag === skipping && !isEmpty) { skipDepth += closes ? -1 : 1; if (!skipDepth) skipping = null; }
      continue;
    }
    if (rules.skipped.has(tag)) {
      if (!closes && !isEmpty) { skipping = tag; skipDepth = 1; }
      continue;
    }
    if (rules.text?.has(tag) && !isEmpty) reading += closes ? -1 : 1;
    if (rules.space.has(tag)) text += " ";
    if (rules.cell.has(tag)) {
      if (closes || isEmpty) { cells.push(squeezed(text)); inCell = false; } else inCell = true;
      text = "";
    } else if (rules.row.has(tag)) {
      if (!closes) continue;
      text = cells.some(Boolean) ? sentenceFromCells(cells) : "";
      cells = [];
      endLine();
    } else if (rules.line.has(tag)) {
      if (inCell) text += " "; else endLine();
    }
    if (length > limit) break;
  }
  endLine();
  return lines;
}

// ---------- tables ----------
// "Inertia | keeps things as they are" reads as "Inertia: keeps things as they
// are", so a table can be asked about like any other sentence
export function sentenceFromCells(cells) {
  const filled = cells.map((x) => x.trim()).filter(Boolean);
  if (filled.length < 2) return filled[0] || "";
  return `${filled[0].endsWith(":") ? filled[0] : `${filled[0]}:`} ${filled.slice(1).join(", ")}`;
}
// lines from a table have tabs between their cells
// A PDF breaks its text wherever a printed line ends. A sentence that goes on
// in the next line is put back together, and so is a word cut in two.
const OPEN_WORDS = new Set("a an the of to in on at by for from with and or as than is are was were az egy és vagy hogy".split(" "));
function goesOn(line, next) {
  if (line.length < 30 || !next || /[.!?:;]$/.test(line)) return false;
  if (/^\p{Ll}/u.test(next)) return true;
  if (!/^[\p{L}\p{N}]/u.test(next)) return false;
  return line.endsWith(",") || OPEN_WORDS.has(line.split(" ").pop().toLowerCase());
}
export function unwrapped(text) {
  const lines = [];
  for (const line of text.split(/\r?\n/)) {
    const next = line.trim();
    const last = lines[lines.length - 1];
    if (last === undefined || !goesOn(last, next)) lines.push(next);
    else lines[lines.length - 1] = /\p{L}-$/u.test(last) ? last.slice(0, -1) + next : `${last} ${next}`;
  }
  return lines.join("\n");
}

export const joinedLines = (lines) => lines.map((l) => (l.includes("\t") ? sentenceFromCells(l.split("\t")) : l)).join("\n");

export const sharedStrings = (xml) => [...xml.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => {
  // how a word is pronounced (in Japanese) isn't part of it
  const plain = (m[1] || "").replace(/<rPh[\s\S]*?<\/rPh>/g, "");
  return [...plain.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((t) => unescaped(t[1])).join("");
});
export const sheetCells = (xml, shared) => [...xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)]
  .map((row) => [...row[1].matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)].map((cell) => {
    const value = [...(cell[2] || "").matchAll(/<(?:v|t)(?:\s[^>]*)?>([^<]*)<\/(?:v|t)>/g)].map((v) => unescaped(v[1])).join("");
    return (cell[1] || "").includes('t="s"') ? shared[Number(value)] || "" : value;
  }))
  .filter((cells) => cells.some(Boolean));

async function sheetsOf(zip, limit = Infinity) {
  // every text in the book stands once, in a list of its own
  const shared = sharedStrings((await zip.text("xl/sharedStrings.xml")) || "");
  const rows = [];
  let length = 0;
  for (const name of zip.folder("xl/worksheets/", "sheet")) {
    if (length >= limit) break;
    for (const row of sheetCells((await zip.text(name)) || "", shared)) {
      if (length >= limit) break;
      rows.push(row);
      length += row.reduce((n, x) => n + x.length + 2, 0);
    }
  }
  return rows;
}
/** The rows of an Excel file, sheet after sheet, each as its cells. */
export async function sheetRows(bytes) {
  const zip = openZip(bytes);
  return zip ? sheetsOf(zip) : [];
}

// ---------- Word (.docx) ----------
export function wordXmlLines(xml) {
  const lines = [];
  let cells = [], text = "", inCell = false;
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<(w:tab|w:br|w:tc|\/w:tc|\/w:tr|\/w:p)(?:\s[^>]*)?\/?>/g)) {
    if (m[2] === undefined) { text += unescaped(m[1]); continue; }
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
export async function wordLines(bytes) {
  const xml = await openZip(bytes)?.text("word/document.xml");
  return xml ? wordXmlLines(xml) : null;
}

// ---------- all of them ----------
export const OFFICE_TYPES = set("docx docm dotx pptx pptm ppsx xlsx xlsm odt odp ods epub html htm xhtml");

async function pagesText(names, zip, rules, limit) {
  const parts = [];
  let length = 0;
  for (const name of names) {
    if (length >= limit) break;
    const page = await zip.text(name);
    const text = page ? joinedLines(markupLines(page, rules, limit - length)) : "";
    if (text) { parts.push(text); length += text.length; }
  }
  return parts.join("\n\n");
}

/** The text of an Office file, or null when it isn't really one. */
export async function officeText(bytes, type, limit = Infinity) {
  if (["html", "htm", "xhtml"].includes(type)) return joinedLines(markupLines(decoded(bytes), RULES.web, limit));
  const zip = openZip(bytes);
  if (!zip) return null;
  if (["docx", "docm", "dotx"].includes(type)) {
    const lines = await wordLines(bytes);
    return lines && joinedLines(lines);
  }
  if (["pptx", "pptm", "ppsx"].includes(type)) {
    const slides = zip.folder("ppt/slides/", "slide");
    return slides.length ? pagesText(slides, zip, RULES.slides, limit) : null;
  }
  if (["xlsx", "xlsm"].includes(type)) return zip.names.includes("xl/workbook.xml") ? (await sheetsOf(zip, limit)).map(sentenceFromCells).join("\n") : null;
  if (["odt", "odp", "ods"].includes(type)) return pagesText(["content.xml"], zip, RULES.openDocument, limit);
  if (type === "epub") {
    const chapters = zip.names.filter((n) => /\.(xhtml|html|htm)$/i.test(n) && !/nav\.|toc\.|cover/i.test(n));
    return chapters.length ? pagesText(chapters, zip, RULES.web, limit) : null;
  }
  return null;
}
