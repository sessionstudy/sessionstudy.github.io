// A PDF made here, in the browser: each page is drawn and goes into the file
// as a picture. Used by a note's share button and the Coach's export.
const SCALE = 2;

/** blocks: { text, size, weight, color, gap, line } or { image, width, height, gap }, or { page, image } for a page of its own (`image` can be a function that draws it when its turn comes); `footer` stands at the bottom of every page. */
export async function makePdf({ name, width = 595, height = 842, margin = 48, footer = "", blocks }) {
  const pages = [];
  const canvas = document.createElement("canvas");
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  const g = canvas.getContext("2d");
  const room = width - margin * 2;
  let y = margin;
  const font = (size, weight = 400) => `${weight} ${size}px -apple-system, system-ui, sans-serif`;
  const clear = () => {
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, width, height);
    g.textBaseline = "top";
    if (footer) { g.font = font(9, 500); g.fillStyle = "#aaa"; g.fillText(footer, margin, height - margin * 0.6); }
    y = margin;
  };
  const keep = async () => pages.push(new Uint8Array(await (await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92))).arrayBuffer()));
  const need = async (h) => { if (y > margin && y + h > height - margin) { await keep(); clear(); } };
  clear();
  for (const b of blocks) {
    if (b.page) {
      // a page of its own, from edge to edge
      if (b !== blocks[0]) { await keep(); clear(); }
      const image = typeof b.image === "function" ? await b.image() : b.image;
      const k = Math.min(width / image.width, height / image.height);
      g.fillStyle = "#fff";
      g.fillRect(0, 0, width, height);
      g.drawImage(image, 0, 0, image.width * k, image.height * k);
      y = height;
      continue;
    }
    if (b.image) {
      const [iw, ih] = [b.width || b.image.width, b.height || b.image.height];
      const k = Math.min(1, room / iw, (height - margin * 2) / ih);
      const [w, h] = [iw * k, ih * k];
      y += b.before || 0;
      await need(h);
      g.drawImage(b.image, margin, y, w, h);
      y += h + (b.gap || 0);
      continue;
    }
    const size = b.size || 14, step = b.line || Math.round(size * 1.21);
    const style = () => { g.font = font(size, b.weight); g.fillStyle = b.color || "#000"; };
    style();
    for (const row of wrap(g, b.text, room)) { await need(step); style(); g.fillText(row, margin, y); y += step; }
    y += b.gap || 0;
  }
  await keep();
  return new File(document_(pages, width, height), `${name}.pdf`, { type: "application/pdf" });
}

// words to rows that fit; a word wider than the page is cut
function wrap(g, text, room) {
  const rows = [];
  let row = "";
  for (let word of text.split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (g.measureText(next).width <= room) { row = next; continue; }
    if (row) rows.push(row);
    while (g.measureText(word).width > room && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && g.measureText(word.slice(0, n)).width > room) n -= 1;
      rows.push(word.slice(0, n));
      word = word.slice(n);
    }
    row = word;
  }
  rows.push(row);
  return rows;
}

function document_(pages, W, H) {
  const enc = new TextEncoder();
  const parts = [], offsets = [];
  let size = 0;
  const push = (x) => { const bytes = typeof x === "string" ? enc.encode(x) : x; parts.push(bytes); size += bytes.length; };
  const object = (n, dict, stream) => { offsets[n] = size; push(`${n} 0 obj\n${dict}\n`); if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); } push("endobj\n"); };
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((jpeg, i) => {
    const n = 3 + i * 3;
    const draw = `q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    object(n + 1, `<< /Length ${draw.length} >>`, draw);
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${W * SCALE} /Height ${H * SCALE} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const xref = size;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return parts;
}

/** The share sheet where there is one (Save to Files is in it), a download elsewhere. */
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    // closed by the student: done. Refused (the tap was too long ago): it's downloaded instead.
    try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
}
