// Turns a line or a shape drawn by hand into a clean one, once the pen is held
// still at its end. InkShapes.swift is its twin in the app.
const PI = Math.PI, COUNT = 64;
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const sum = (list, value) => list.reduce((all, x, i) => all + value(x, i), 0);
const walk = (line) => sum(line, (p, i) => (i ? distance(line[i - 1], p) : 0));
const mean = (points) => ({ x: sum(points, (p) => p.x) / points.length, y: sum(points, (p) => p.y) / points.length });
const furthest = (list, value) => list.reduce((best, x, i) => (value(x) > value(list[best]) ? i : best), 0);
/** How far a point is from the part between a and b. */
function off(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy;
  const t = d > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / d)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
const turn = (p, angle, c) => ({ x: c.x + (p.x - c.x) * Math.cos(angle) - (p.y - c.y) * Math.sin(angle), y: c.y + (p.x - c.x) * Math.sin(angle) + (p.y - c.y) * Math.cos(angle) });
/** How far an angle is from the nearest whole step. */
const lean = (angle, step) => angle - Math.round(angle / step) * step;
/** How much the way turns at b. */
const turned = (a, b, c) => lean(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x), 2 * PI);

/** The same line in 64 points, equally far apart. */
function evenly(drawn) {
  const line = [];
  // a pen that's held still trembles
  for (const p of drawn) if (!line.length || distance(line.at(-1), p) >= 2) line.push(p);
  if (line.length < 2) return [];
  const step = walk(line) / (COUNT - 1), out = [line[0]];
  let from = line[0], left = step, i = 1;
  while (i < line.length && out.length < COUNT - 1) {
    const d = distance(from, line[i]);
    if (d >= left) { from = mix(from, line[i], left / d); out.push(from); left = step; } else { left -= d; from = line[i]; i++; }
  }
  while (out.length < COUNT) out.push(line.at(-1));
  return out;
}
/** Both ends are pulled to the middle between them, the rest a little less. */
function closed(points) {
  const a = points[0], b = points.at(-1);
  return points.slice(0, -1).map((p, i) => { const share = i / (points.length - 1) - 0.5; return { x: p.x + (a.x - b.x) * share, y: p.y + (a.y - b.y) * share }; });
}
/** The ends, and every point where the line really bends. */
function bends(line, slack) {
  if (line.length < 3) return line;
  const a = line[0], b = line.at(-1), i = furthest(line, (p) => off(p, a, b));
  if (off(line[i], a, b) <= slack) return [a, b];
  return [...bends(line.slice(0, i + 1), slack).slice(0, -1), ...bends(line.slice(i), slack)];
}
/** Nearly level or nearly upright becomes exactly that. */
function levelled(a, b) {
  if (Math.abs(lean(Math.atan2(b.y - a.y, b.x - a.x), PI / 2)) >= 0.07) return [a, b];
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  return Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? [{ x: a.x, y }, { x: b.x, y }] : [{ x, y: a.y }, { x, y: b.y }];
}

/** { kind, points }, or null when it isn't clearly one of the shapes: then it stays as drawn. */
export function clean(drawn, onlyLines = false) {
  const points = evenly(drawn);
  if (!points.length) return null;
  const first = points[0], last = points.at(-1), xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (size <= 20) return null;
  const chord = distance(first, last);
  if (chord > size * 0.8 && walk(points) < chord * 1.25 && points.every((p) => off(p, first, last) < Math.max(3, chord * 0.09))) return { kind: "line", points: levelled(first, last) };
  if (onlyLines) return null;
  if (chord >= size * 0.3) return arrow(points);
  const loop = closed(points);
  return round(loop) || star(loop) || polygon(loop, size);
}

function round(loop) {
  const m = mean(loop);
  const xx = sum(loop, (p) => (p.x - m.x) ** 2), xy = sum(loop, (p) => (p.x - m.x) * (p.y - m.y)), yy = sum(loop, (p) => (p.y - m.y) ** 2);
  let angle = Math.atan2(2 * xy, xx - yy) / 2;
  const reach = (way) => {
    const spun = loop.map((p) => turn(p, -way, m)), xs = spun.map((p) => p.x), ys = spun.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return [turn({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, way, m), (x1 - x0) / 2, (y1 - y0) / 2];
  };
  let [center, a, b] = reach(angle);
  // nearly round or nearly level counts as such
  if (Math.min(a, b) / Math.max(a, b) > 0.85 || Math.abs(lean(angle, PI / 2)) < 0.17) { angle = 0; [center, a, b] = reach(0); }
  if (Math.min(a, b) <= 4) return null;
  const miss = sum(loop, (p) => { const q = turn(p, -angle, center); return Math.abs(Math.hypot((q.x - center.x) / a, (q.y - center.y) / b) - 1); }) / loop.length;
  if (miss >= 0.1) return null;
  const isCircle = Math.min(a, b) / Math.max(a, b) > 0.85;
  if (isCircle) a = b = (a + b) / 2;
  const points = Array.from({ length: 65 }, (_, i) => turn({ x: center.x + a * Math.cos((i / 64) * 2 * PI), y: center.y + b * Math.sin((i / 64) * 2 * PI) }, angle, center));
  return { kind: isCircle ? "circle" : "ellipse", points };
}

/** Five tips around the middle, drawn along its outline or in one go across itself. */
function star(loop) {
  const m = mean(loop), n = loop.length, far = loop.map((p) => distance(p, m));
  const tips = loop.map((_, i) => i).filter((i) => [1, 2, 3, 4].every((k) => far[i] >= far[(i + k) % n] && far[i] > far[(i - k + n) % n]));
  if (tips.length !== 5) return null;
  const dips = tips.map((from, k) => { let least = Infinity; for (let i = from; i <= (k < 4 ? tips[k + 1] : tips[0] + n); i++) least = Math.min(least, far[i % n]); return least; });
  if (sum(tips, (i) => far[i]) <= 1.4 * sum(dips, (d) => d)) return null;
  const swept = sum(loop, (a, i) => { const b = loop[(i + 1) % n]; return lean(Math.atan2(b.y - m.y, b.x - m.x) - Math.atan2(a.y - m.y, a.x - m.x), 2 * PI); });
  const turns = Math.round(Math.abs(swept) / (2 * PI));
  if (turns !== 1 && turns !== 2) return null;
  const center = mean(tips.map((i) => loop[i])), r = sum(tips, (i) => distance(loop[i], center)) / 5;
  const ways = tips.map((i) => Math.atan2(loop[i].y - center.y, loop[i].x - center.x));
  let way = Math.atan2(sum(ways, (w) => Math.sin(5 * w)), sum(ways, (w) => Math.cos(5 * w))) / 5;
  const tilt = lean(way + PI / 2, (2 * PI) / 5);
  if (Math.abs(tilt) < 0.21) way -= tilt;
  const at = (step, reach) => ({ x: center.x + reach * Math.cos(way + (step * PI) / 5), y: center.y + reach * Math.sin(way + (step * PI) / 5) });
  return { kind: "star", points: turns === 2 ? [0, 1, 2, 3, 4, 5].map((i) => at(i * 4, r)) : Array.from({ length: 11 }, (_, i) => at(i, i % 2 ? r * 0.382 : r)) };
}

function polygon(loop, size) {
  const m = mean(loop), start = furthest(loop, (p) => distance(p, m));
  const line = [...loop.slice(start), ...loop.slice(0, start + 1)], across = furthest(line, (p) => distance(p, line[0]));
  if (across <= 0 || across >= line.length - 1) return null;
  const corners = [...bends(line.slice(0, across + 1), size * 0.06).slice(0, -1), ...bends(line.slice(across), size * 0.06).slice(0, -1)];
  const near = (i) => corners[(i + corners.length) % corners.length];
  // a corner that hardly turns, or stands right by the next one, is none
  while (corners.length > 3) {
    const i = corners.findIndex((b, k) => distance(b, near(k + 1)) < size * 0.1 || Math.abs(turned(near(k - 1), b, near(k + 1))) < 0.5);
    if (i < 0) break;
    corners.splice(i, 1);
  }
  const turns = corners.map((b, k) => turned(near(k - 1), b, near(k + 1)));
  if (!turns.every((t) => t > 0.3) && !turns.every((t) => t < -0.3)) return null;
  const center = mean(corners);
  const sides = corners.map((a, k) => { const b = near(k + 1); return { way: Math.atan2(b.y - a.y, b.x - a.x), length: distance(a, b) }; });
  if (corners.length === 3) {
    // it stands on the side that's nearly level
    const tilt = sides.map((s) => lean(s.way, PI)).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    const level = Math.abs(tilt) < 0.13 ? corners.map((p) => turn(p, -tilt, center)) : corners;
    return { kind: "triangle", points: [...level, level[0]] };
  }
  if (corners.length !== 4) return null;
  if (!turns.every((t) => Math.abs(Math.abs(t) - PI / 2) < 0.32)) return { kind: "quadrilateral", points: [...corners, corners[0]] };
  let tilt = Math.atan2(sum(sides, (s) => s.length * Math.sin(4 * s.way)), sum(sides, (s) => s.length * Math.cos(4 * s.way))) / 4;
  const flat = corners.map((p) => turn(p, -tilt, center));
  let w = sum(flat, (p) => Math.abs(p.x - center.x)) / 4, h = sum(flat, (p) => Math.abs(p.y - center.y)) / 4;
  const isSquare = Math.min(w, h) / Math.max(w, h) > 0.87;
  if (isSquare) w = h = (w + h) / 2;
  if (Math.abs(tilt) < 0.17) tilt = 0;
  return { kind: isSquare ? "square" : "rectangle", points: [[-w, -h], [w, -h], [w, h], [-w, h], [-w, -h]].map(([x, y]) => turn({ x: center.x + x, y: center.y + y }, tilt, center)) };
}

/** A straight shaft, and at its tip something on both sides that points back. */
function arrow(points) {
  const start = points[0], far = Math.max(...points.map((p) => distance(p, start)));
  // the pen comes back to the tip between the two sides: the first time counts
  const near = points.findIndex((p) => distance(p, start) > far * 0.95);
  const end = near + furthest(points.slice(near, near + 5), (p) => distance(p, start)), tip = points[end], length = distance(start, tip);
  if (length <= 24 || end >= points.length - 4 || !points.slice(0, end + 1).every((p) => off(p, start, tip) < Math.max(3, length * 0.1))) return null;
  const way = { x: (tip.x - start.x) / length, y: (tip.y - start.y) / length };
  const head = points.slice(end + 1).map((p) => ({ back: -((p.x - tip.x) * way.x + (p.y - tip.y) * way.y), side: way.x * (p.y - tip.y) - way.y * (p.x - tip.x) }));
  const barbs = [head[furthest(head, (p) => p.side)], head[furthest(head, (p) => -p.side)]];
  if (!head.every((p) => p.back > -length * 0.08 && p.back < length * 0.6) || !barbs.every((p) => Math.abs(p.side) > length * 0.06 && Math.abs(p.side) < length * 0.5 && p.back > 0) || barbs[0].side <= 0 || barbs[1].side >= 0) return null;
  const long = Math.min(length * 0.45, sum(barbs, (p) => Math.hypot(p.back, p.side)) / 2);
  const wide = Math.min(0.8, Math.max(0.38, sum(barbs, (p) => Math.atan2(Math.abs(p.side), p.back)) / 2));
  const [a, b] = levelled(start, tip), home = Math.atan2(a.y - b.y, a.x - b.x);
  const ends = [home - wide, home + wide].map((angle) => ({ x: b.x + long * Math.cos(angle), y: b.y + long * Math.sin(angle) }));
  return { kind: "arrow", points: [a, b, ends[0], b, ends[1]] };
}

/** The shape as a stroke's points: right before and after a corner stands another one, so the curve through them stays sharp. */
export function strokeOf({ kind, points }, f = 1) {
  const press = (p) => ({ x: p.x, y: p.y, f });
  if (kind === "circle" || kind === "ellipse" || points.length < 3) return points.map(press);
  return points.flatMap((p, i) => {
    const by = (q) => mix(p, q, Math.min(0.3, 0.5 / distance(p, q)));
    return [...(i ? [by(points[i - 1])] : []), p, ...(points[i + 1] ? [by(points[i + 1])] : [])].map(press);
  });
}
