// Scene renderer: one SVG, keyed elements, tweened positions, packets along links, timeline playhead.
// Coordinates in lessons are grid units (U px). All SVG text is monospace, so width = chars × 0.6em.
import { KIND, iconSvg } from './icons.js';

export const U = 20;
const NS = 'http://www.w3.org/2000/svg';
const TILE = { sm: 44, md: 56, lg: 72 };
const CELL_H = 30;
const LANE_H = 64;
const LANE_LABEL = 150; // minimum width of the lane-label column; grows with the longest label
const TWEEN_MS = 520;
const MIN_W = 620;
const MIN_H = 340;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const textW = (s, px) => [...String(s ?? '')].length * px * 0.6;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Word-wrap for monospace text: max chars per line. */
export function wrap(text, maxChars) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      if (!w) continue;
      if (line && [...line].length + 1 + [...w].length > maxChars) { out.push(line); line = w; }
      else line = line ? `${line} ${w}` : w;
    }
    out.push(line);
  }
  return out;
}

// ───────────────────────── model ─────────────────────────

function build(scene = {}) {
  const m = { nodes: new Map(), groups: new Map(), links: new Map(), flows: arr(scene.flows), zones: arr(scene.zones), notes: arr(scene.notes), timeline: scene.timeline || null };
  for (const [id, n] of Object.entries(scene.nodes || {})) {
    const k = KIND[n.kind] || KIND.server;
    m.nodes.set(id, { ...n, id, tone: n.tone || k.tone, icon: n.icon || k.icon, size: TILE[n.size || 'md'], px: n.x * U, py: n.y * U });
  }
  for (const [id, g] of Object.entries(scene.groups || {})) {
    const cells = g.cells.map((c) => (typeof c === 'string' || typeof c === 'number' ? { t: String(c) } : c));
    const dir = g.dir || 'row';
    const cw = g.cw ? g.cw * U : Math.max(34, ...cells.map((c) => textW(c.t, 12) + 18));
    const ch = g.ch ? g.ch * U : CELL_H;
    const gap = (g.gap || 0) * U;
    const n = cells.length;
    const w = dir === 'row' ? n * cw + (n - 1) * gap : cw;
    const h = dir === 'row' ? ch : n * ch + (n - 1) * gap;
    m.groups.set(id, { ...g, id, cells, dir, cw, ch, gap, w, h, px: g.x * U, py: g.y * U });
  }
  for (const [id, l] of Object.entries(scene.links || {})) m.links.set(id, { ...l, id });
  return m;
}

function rectOf(m, ref) {
  if (Array.isArray(ref)) return { x: ref[0] * U, y: ref[1] * U, w: 0, h: 0 };
  const n = m.nodes.get(ref);
  if (n) return { x: n.px - n.size / 2, y: n.py - n.size / 2, w: n.size, h: n.size };
  const [gid, idx] = String(ref).split('.');
  const g = m.groups.get(gid);
  if (!g) throw new Error(`Link endpoint "${ref}" not found`);
  if (idx == null) return { x: g.px, y: g.py, w: g.w, h: g.h };
  const off = +idx * ((g.dir === 'row' ? g.cw : g.ch) + g.gap);
  return g.dir === 'row' ? { x: g.px + off, y: g.py, w: g.cw, h: g.ch } : { x: g.px, y: g.py + off, w: g.cw, h: g.ch };
}

function exitPoint(r, tx, ty, pad) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (!r.w) return [cx, cy];
  const dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const s = 1 / Math.max(Math.abs(dx) / (r.w / 2 + pad), Math.abs(dy) / (r.h / 2 + pad));
  return [cx + dx * s, cy + dy * s];
}

function linkGeom(m, l) {
  const ra = rectOf(m, l.from), rb = rectOf(m, l.to);
  const ca = [ra.x + ra.w / 2, ra.y + ra.h / 2], cb = [rb.x + rb.w / 2, rb.y + rb.h / 2];
  const len = Math.hypot(cb[0] - ca[0], cb[1] - ca[1]) || 1;
  const bend = l.curve || 0;
  const c = [(ca[0] + cb[0]) / 2 - ((cb[1] - ca[1]) / len) * bend * len, (ca[1] + cb[1]) / 2 + ((cb[0] - ca[0]) / len) * bend * len];
  const a = exitPoint(ra, c[0], c[1], 6), b = exitPoint(rb, c[0], c[1], 6);
  const d = bend ? `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}` : `M${a[0]},${a[1]} L${b[0]},${b[1]}`;
  const mid = bend ? [0.25 * a[0] + 0.5 * c[0] + 0.25 * b[0], 0.25 * a[1] + 0.5 * c[1] + 0.25 * b[1]] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ctrl = bend ? c : a;
  return { a, b, c: ctrl, d, mid };
}

const head = ([x, y], [fx, fy]) => {
  const ang = Math.atan2(y - fy, x - fx), s = 8;
  const p = (da) => `${x - s * Math.cos(ang + da)},${y - s * Math.sin(ang + da)}`;
  return `M${p(0.45)} L${x},${y} L${p(-0.45)}`;
};

// ───────────────────────── markup ─────────────────────────

function pill(text, tone, y, extra = '') {
  const w = textW(text, 11) + 16;
  return `<g class="pill tone-${tone || 'gray'} ${extra}" transform="translate(0,${y})"><rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="10"/><text y="0.5">${esc(text)}</text></g>`;
}

function nodeInner(n) {
  const s = n.size, h = s / 2, ic = s * 0.46;
  let out = `<rect class="tile-shadow" x="${-h + 3}" y="${-h + 3}" width="${s}" height="${s}" rx="${s * 0.22}"/>`;
  out += `<rect class="tile" x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s * 0.22}"/>`;
  out += `<g class="tile-icon" transform="translate(${-ic / 2},${-ic / 2}) scale(${ic / 24})">${iconSvg(n.icon)}</g>`;
  if (n.load != null) {
    const bw = s - 14;
    out += `<rect class="load-bg" x="${-bw / 2}" y="${h - 9}" width="${bw}" height="4" rx="2"/><rect class="load ${n.load > 0.85 ? 'load-hot' : ''}" x="${-bw / 2}" y="${h - 9}" width="${bw * clamp(n.load, 0, 1)}" height="4" rx="2"/>`;
  }
  if (n.badge != null) out += `<g class="badge" transform="translate(${h - 2},${-h + 2})"><circle r="10"/><text y="0.5">${esc(n.badge)}</text></g>`;
  if (n.state === 'down') out += `<path class="x-mark" d="M${-h + 10},${-h + 10} L${h - 10},${h - 10} M${h - 10},${-h + 10} L${-h + 10},${h - 10}"/>`;
  let ly = h + 16;
  for (const line of arr(n.label)) { out += `<text class="node-label" y="${ly}">${esc(line)}</text>`; ly += 15; }
  for (const line of arr(n.sub)) { out += `<text class="node-sub" y="${ly}">${esc(line)}</text>`; ly += 14; }
  arr(n.tags).forEach((t, i) => {
    const tag = typeof t === 'string' ? { text: t } : t;
    out += pill(tag.text, tag.tone, -h - 16 - i * 24);
  });
  return out;
}

function nodeBox(n) {
  const h = n.size / 2;
  const lines = arr(n.label).length * 15 + arr(n.sub).length * 14;
  const wl = Math.max(n.size, ...arr(n.label).map((s) => textW(s, 12)), ...arr(n.sub).map((s) => textW(s, 11)), ...arr(n.tags).map((t) => textW(typeof t === 'string' ? t : t.text, 11) + 16));
  const top = h + arr(n.tags).length * 24 + 4;
  return { x: n.px - wl / 2, y: n.py - top, w: wl, h: top + h + 8 + lines };
}

function groupInner(g) {
  let out = '';
  if (g.label) out += `<text class="group-label" x="0" y="-9">${esc(g.label)}</text>`;
  g.cells.forEach((c, i) => {
    const off = i * ((g.dir === 'row' ? g.cw : g.ch) + g.gap);
    const [x, y] = g.dir === 'row' ? [off, 0] : [0, off];
    const cls = `cell tone-${c.tone || g.tone || 'paper'}${c.mark ? ` mark-${c.mark}` : ''}`;
    out += `<g class="${cls}" transform="translate(${x},${y})"><rect width="${g.cw}" height="${g.ch}" rx="3"/><text x="${g.cw / 2}" y="${g.ch / 2 + 0.5}">${esc(c.t)}</text>`;
    if (c.mark === 'dead') out += `<path class="strike" d="M6,${g.ch / 2} L${g.cw - 6},${g.ch / 2}"/>`;
    if (c.sub) out += `<text class="cell-sub" x="${g.cw / 2}" y="${g.ch + 12}">${esc(c.sub)}</text>`;
    out += `</g>`;
  });
  if (g.note) out += `<text class="group-note" x="0" y="${g.h + (g.cells.some((c) => c.sub) ? 28 : 16)}">${esc(g.note)}</text>`;
  return out;
}

function groupBox(g) {
  const lw = Math.max(textW(g.label, 12), textW(g.note, 11));
  const extra = (g.note ? 22 : 0) + (g.cells.some((c) => c.sub) ? 14 : 0);
  return { x: g.px, y: g.py - (g.label ? 22 : 0), w: Math.max(g.w, lw), h: g.h + (g.label ? 22 : 0) + extra };
}

function zoneMarkup(z) {
  const x = z.x * U, y = z.y * U, w = z.w * U, h = z.h * U;
  return `<g class="zone tone-${z.tone || 'gray'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>${z.label ? `<text x="${x + 12}" y="${y + 18}">${esc(z.label)}</text>` : ''}</g>`;
}

function noteGeom(nt) {
  const w = (nt.w || 12) * U;
  const lines = wrap(nt.text, Math.max(8, Math.floor((w - 20) / (12 * 0.6))));
  return { x: nt.x * U, y: nt.y * U, w, h: lines.length * 17 + 16, lines };
}

function noteMarkup(nt) {
  const g = noteGeom(nt);
  const text = g.lines.map((l, i) => `<tspan x="${g.x + 10}" y="${g.y + 20 + i * 17}">${esc(l)}</tspan>`).join('');
  return `<g class="note tone-${nt.tone || 'amber'}"><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6"/><text>${text}</text></g>`;
}

// ───────────────────────── timeline ─────────────────────────

function tlGeom(tl) {
  const x = (tl.x || 0) * U, y = (tl.y || 0) * U, w = (tl.w || 34) * U;
  const [t0, t1] = tl.span || [0, 10];
  const laneH = (tl.laneH || LANE_H / U) * U;
  const col = Math.max(LANE_LABEL, ...tl.lanes.map((l) => textW(l.label, 12) + ((l.icon || KIND[l.kind]) ? 36 : 0) + 16));
  const tx = (t) => x + col + ((t - t0) / (t1 - t0)) * (w - col - 20);
  const ly = new Map(tl.lanes.map((l, i) => [l.id, y + 34 + i * laneH + laneH / 2]));
  return { x, y, w: Math.max(w, col + 200), h: 34 + tl.lanes.length * laneH + 10, t0, t1, tx, ly, laneH, col };
}

function timelineMarkup(tl) {
  const G = tlGeom(tl);
  let out = `<g class="tl-axis"><text class="tl-axis-label" x="${G.x + G.col}" y="${G.y + 14}">${esc(tl.axis || 'time →')}</text></g>`;
  for (const l of tl.lanes) {
    const y = G.ly.get(l.id), k = KIND[l.kind] || {};
    const ic = l.icon || k.icon;
    out += `<g class="tl-lane tone-${l.tone || k.tone || 'gray'}">`;
    out += `<line class="tl-line" x1="${G.x + G.col - 8}" y1="${y}" x2="${G.x + G.w}" y2="${y}"/>`;
    if (ic) out += `<g class="tl-icon" transform="translate(${G.x},${y - 14})"><rect width="28" height="28" rx="7"/><g transform="translate(5,5) scale(0.75)">${iconSvg(ic)}</g></g>`;
    out += `<text class="tl-lane-label" x="${G.x + (ic ? 36 : 0)}" y="${y + 0.5}">${esc(l.label)}</text></g>`;
  }
  tl.items.forEach((it, i) => {
    const tone = it.tone || 'ink';
    if (it.bar != null) {
      const y = G.ly.get(it.lane), x1 = G.tx(it.t), x2 = G.tx(it.t2);
      out += `<g class="tl-item tl-bar tone-${tone}" data-i="${i}"><rect x="${x1}" y="${y - 15}" width="${x2 - x1}" height="30" rx="8" data-w="${x2 - x1}"/><text x="${x1 + 8}" y="${y - 21}">${esc(it.bar)}</text></g>`;
    } else if (it.mark != null) {
      const x = G.tx(it.t);
      out += `<g class="tl-item tl-mark tone-${tone}" data-i="${i}"><line x1="${x}" y1="${G.y + 24}" x2="${x}" y2="${G.y + G.h - 6}"/><text x="${x + 5}" y="${G.y + 32}">${esc(it.mark)}</text></g>`;
    } else if (it.msg != null) {
      const a = [G.tx(it.t), G.ly.get(it.lane)], b0 = [G.tx(it.t2 ?? it.t + 1), G.ly.get(it.to)];
      const b = it.lost ? [lerp(a[0], b0[0], 0.6), lerp(a[1], b0[1], 0.6)] : b0;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const lx = (a[0] + b[0]) / 2, ly = (a[1] + b[1]) / 2;
      out += `<g class="tl-item tl-msg tone-${tone}${it.lost ? ' lost' : ''}" data-i="${i}">`;
      out += `<path class="tl-msg-line" d="M${a[0]},${a[1]} L${b[0]},${b[1]}" stroke-dasharray="${len}" stroke-dashoffset="${len}" data-len="${len}"/>`;
      out += it.lost ? `<path class="tl-msg-end lost-x" d="M${b[0] - 6},${b[1] - 6} L${b[0] + 6},${b[1] + 6} M${b[0] + 6},${b[1] - 6} L${b[0] - 6},${b[1] + 6}"/>` : `<path class="tl-msg-end" d="${head(b, a)}"/>`;
      if (it.msg) { const w = textW(it.msg, 11) + 12; out += `<g class="tl-msg-label" transform="translate(${lx},${ly})"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="5"/><text y="0.5">${esc(it.msg)}</text></g>`; }
      out += `</g>`;
    } else if (it.op != null) {
      const w = textW(it.op, 11) + 14, y = G.ly.get(it.lane);
      const x = Math.max(G.tx(it.t), G.x + G.col + w / 2); // never spill into the lane-label column
      out += `<g class="tl-item tl-op tone-${tone}" data-i="${i}" transform="translate(${x},${y})"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="6"/><text y="0.5">${esc(it.op)}</text></g>`;
    } else if (it.note != null) {
      const x = G.tx(it.t), y = G.ly.get(it.lane) + 26;
      out += `<g class="tl-item tl-note" data-i="${i}"><text x="${x}" y="${y}">${esc(it.note)}</text></g>`;
    }
  });
  out += `<g class="tl-playhead"><line x1="0" y1="${G.y + 22}" x2="0" y2="${G.y + G.h - 4}"/></g>`;
  return out;
}

const itemEnd = (it) => (it.msg != null ? it.t2 ?? it.t + 1 : it.bar != null ? it.t2 : it.t);

// ───────────────────────── stage ─────────────────────────

const PKT_KINDS = ['req', 'res', 'write', 'read', 'repl', 'event', 'fail', 'ping', 'slow'];
export const LEGEND = {
  req: 'request', res: 'response', write: 'write', read: 'read', repl: 'replication', event: 'event', fail: 'failed', ping: 'heartbeat', slow: 'slow',
};

export function createStage(host) {
  host.innerHTML = '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'stage-svg');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  host.append(svg);
  const layer = (name) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', `layer-${name}`); svg.append(g); return g; };
  const L = { zones: layer('zones'), links: layer('links'), groups: layer('groups'), timeline: layer('timeline'), nodes: layer('nodes'), packets: layer('packets'), notes: layer('notes') };

  const els = { nodes: new Map(), groups: new Map(), links: new Map() };
  let live = build({});
  let vb = null, vbFrom = null, vbTo = null;
  let tween = null; // { start, from: Map(key → [x,y]) }
  let packets = [], spawn = new Map();
  let tl = null; // { spec, geom, time, el, hold }
  let paused = false, raf = 0, last = 0;

  const mk = (layerEl, cls) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', cls); layerEl.append(g); return g; };
  const leave = (el) => { el.classList.add('leave'); setTimeout(() => el.remove(), 260); };

  function bounds(m) {
    const boxes = [];
    for (const n of m.nodes.values()) boxes.push(nodeBox(n));
    for (const g of m.groups.values()) boxes.push(groupBox(g));
    for (const z of m.zones) boxes.push({ x: z.x * U, y: z.y * U, w: z.w * U, h: z.h * U });
    for (const nt of m.notes) boxes.push(noteGeom(nt));
    if (m.timeline) { const G = tlGeom(m.timeline); boxes.push({ x: G.x, y: G.y, w: G.w, h: G.h }); }
    for (const l of m.links.values()) if (l.label) { const { mid } = linkGeom(m, l); const w = textW(l.label, 11) + 16; boxes.push({ x: mid[0] - w / 2, y: mid[1] - 10, w, h: 20 }); }
    if (!boxes.length) return { x: 0, y: 0, w: MIN_W, h: MIN_H };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const b of boxes) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    const pad = 28;
    let w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // floor the zoom so tiny scenes don't blow up; scale the floor down on narrow (phone) stages
    const k = Math.min(1, host.clientWidth / 900);
    w = Math.max(w, MIN_W * k); h = Math.max(h, MIN_H * k);
    // match host aspect so "meet" does not leave the diagram tiny
    const r = host.clientWidth / Math.max(1, host.clientHeight);
    if (r > 0) { if (w / h < r) w = h * r; else h = w / r; }
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  const contains = (a, b) => b.x >= a.x - 1 && b.y >= a.y - 1 && b.x + b.w <= a.x + a.w + 1 && b.y + b.h <= a.y + a.h + 1;
  const setVB = (b) => { vb = b; svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`); };

  function placeAll() {
    for (const [id, n] of live.nodes) els.nodes.get(id)?.setAttribute('transform', `translate(${n.px},${n.py})`);
    for (const [id, g] of live.groups) els.groups.get(id)?.setAttribute('transform', `translate(${g.px},${g.py})`);
    for (const [id, l] of live.links) {
      const el = els.links.get(id);
      if (!el) continue;
      const geo = linkGeom(live, l);
      el.querySelector('.link-path').setAttribute('d', geo.d);
      const hd = el.querySelectorAll('.link-head');
      if (hd[0]) hd[0].setAttribute('d', head(geo.b, geo.c === geo.a ? geo.a : geo.c));
      if (hd[1]) hd[1].setAttribute('d', head(geo.a, geo.c === geo.a ? geo.b : geo.c));
      const lab = el.querySelector('.link-label');
      if (lab) lab.setAttribute('transform', `translate(${geo.mid[0]},${geo.mid[1]})`);
      const br = el.querySelector('.link-broken');
      if (br) br.setAttribute('transform', `translate(${geo.mid[0]},${geo.mid[1]})`);
    }
  }

  function linkInner(l) {
    const heads = l.heads || 'end';
    let out = `<path class="link-path"/>`;
    if (heads === 'end' || heads === 'both') out += `<path class="link-head"/>`;
    if (heads === 'both') out += `<path class="link-head"/>`;
    if (l.broken) out += `<g class="link-broken"><circle r="10"/><path d="M-4,-4 L4,4 M4,-4 L-4,4"/></g>`;
    else if (l.label) { const w = textW(l.label, 11) + 16; out += `<g class="link-label"><rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="6"/><text y="0.5">${esc(l.label)}</text></g>`; }
    return out;
  }

  const sig = (o) => JSON.stringify({ ...o, x: 0, y: 0, px: 0, py: 0 });

  function show(scene, { instant = false } = {}) {
    const next = build(scene);
    const from = new Map();
    const motion = !instant && !reduced.matches;

    // nodes
    for (const [id, n] of next.nodes) {
      let el = els.nodes.get(id);
      const prev = live.nodes.get(id);
      if (!el) { el = mk(L.nodes, ''); els.nodes.set(id, el); if (motion) el.classList.add('enter'); }
      el.setAttribute('class', `node tone-${n.tone}${n.state ? ` state-${n.state}` : ''}${el.classList.contains('enter') ? ' enter' : ''}`);
      const s = sig(n);
      if (el.dataset.sig !== s) { el.innerHTML = nodeInner(n); if (prev && motion) { el.classList.remove('changed'); el.getBoundingClientRect(); el.classList.add('changed'); } el.dataset.sig = s; }
      if (prev && motion) from.set(`n:${id}`, [prev.px, prev.py]);
    }
    for (const [id, el] of els.nodes) if (!next.nodes.has(id)) { els.nodes.delete(id); leave(el); }

    // groups
    for (const [id, g] of next.groups) {
      let el = els.groups.get(id);
      const prev = live.groups.get(id);
      if (!el) { el = mk(L.groups, 'group'); els.groups.set(id, el); if (motion) el.classList.add('enter'); }
      const s = sig(g);
      if (el.dataset.sig !== s) { el.innerHTML = groupInner(g); el.dataset.sig = s; }
      if (prev && motion) from.set(`g:${id}`, [prev.px, prev.py]);
    }
    for (const [id, el] of els.groups) if (!next.groups.has(id)) { els.groups.delete(id); leave(el); }

    // links
    for (const [id, l] of next.links) {
      let el = els.links.get(id);
      if (!el) { el = mk(L.links, ''); els.links.set(id, el); if (motion) el.classList.add('enter'); }
      el.setAttribute('class', `link tone-${l.tone || 'ink'}${l.dash ? ' dash' : ''}${l.broken ? ' broken' : ''}${el.classList.contains('enter') ? ' enter' : ''}`);
      const s = sig(l);
      if (el.dataset.sig !== s) { el.innerHTML = linkInner(l); el.dataset.sig = s; }
    }
    for (const [id, el] of els.links) if (!next.links.has(id)) { els.links.delete(id); leave(el); }

    // zones + notes: cheap, rebuild when changed
    const zs = JSON.stringify(next.zones);
    if (L.zones.dataset.sig !== zs) { L.zones.innerHTML = next.zones.map(zoneMarkup).join(''); L.zones.dataset.sig = zs; }
    const ns = JSON.stringify(next.notes);
    if (L.notes.dataset.sig !== ns) { L.notes.innerHTML = next.notes.map(noteMarkup).join(''); L.notes.dataset.sig = ns; if (motion) { L.notes.classList.remove('enter'); L.notes.getBoundingClientRect(); L.notes.classList.add('enter'); } }

    // timeline
    const ts = JSON.stringify(next.timeline);
    if (L.timeline.dataset.sig !== ts) {
      L.timeline.innerHTML = next.timeline ? timelineMarkup(next.timeline) : '';
      L.timeline.dataset.sig = ts;
    }
    tl = next.timeline ? { spec: next.timeline, geom: tlGeom(next.timeline), time: next.timeline.span?.[0] ?? 0, hold: 0 } : null;
    if (tl && (reduced.matches || next.timeline.static)) tl.time = tl.geom.t1;
    renderTimeline();

    // packets restart
    for (const p of packets) p.circle.remove();
    packets = [];
    spawn = new Map(next.flows.map((f, i) => [i, 0.9]));

    // camera fits the target layout — measure before rewinding positions to their tween start
    const nb = bounds(next);
    live = next;
    if (from.size) {
      for (const [k, [x, y]] of from) {
        const o = k[0] === 'n' ? live.nodes.get(k.slice(2)) : live.groups.get(k.slice(2));
        o.tx = o.px; o.ty = o.py; o.px = x; o.py = y;
      }
    }
    const keep = vb && contains(vb, shrink(nb)) && nb.w * nb.h > vb.w * vb.h * 0.5;
    const goal = keep ? vb : nb;
    if (motion && vb && (from.size || goal !== vb)) {
      tween = { start: performance.now(), from };
      vbFrom = vb; vbTo = goal;
    } else {
      tween = null;
      for (const o of [...live.nodes.values(), ...live.groups.values()]) if (o.tx != null) { o.px = o.tx; o.py = o.ty; delete o.tx; delete o.ty; }
      setVB(goal);
    }
    placeAll();
    requestAnimationFrame(() => {
      for (const el of svg.querySelectorAll('.enter')) el.classList.remove('enter');
      L.notes.classList.remove('enter');
    });
    loop();
  }

  // ignore padding / aspect inflation when deciding whether to keep the camera
  function shrink(b) { const p = 24; return { x: b.x + p, y: b.y + p, w: Math.max(0, b.w - 2 * p), h: Math.max(0, b.h - 2 * p) }; }

  function renderTimeline() {
    if (!tl) return;
    const items = tl.spec.items;
    const nodes = L.timeline.querySelectorAll('.tl-item');
    nodes.forEach((el) => {
      const it = items[+el.dataset.i];
      const on = tl.time >= it.t;
      el.classList.toggle('on', on);
      if (it.msg != null) {
        const p = clamp((tl.time - it.t) / ((it.t2 ?? it.t + 1) - it.t || 1), 0, 1);
        const path = el.querySelector('.tl-msg-line');
        path.setAttribute('stroke-dashoffset', String(+path.dataset.len * (1 - p)));
        el.classList.toggle('done', p >= 1);
      } else if (it.bar != null) {
        const r = el.querySelector('rect');
        const w = +r.dataset.w;
        const p = clamp((tl.time - it.t) / (it.t2 - it.t || 1), 0, 1);
        r.setAttribute('width', String(Math.max(0, w * p)));
      }
    });
    const ph = L.timeline.querySelector('.tl-playhead');
    if (ph) {
      const t = Math.min(tl.time, tl.geom.t1);
      ph.setAttribute('transform', `translate(${tl.geom.tx(t)},0)`);
      ph.classList.toggle('hidden', tl.time >= tl.geom.t1);
    }
  }

  function tickPackets(dt) {
    live.flows.forEach((f, i) => {
      if (!live.links.has(f.link)) return;
      let acc = (spawn.get(i) || 0) + dt * (f.rate ?? 1);
      if (acc >= 1.2) {
        acc = 0;
        const el = els.links.get(f.link)?.querySelector('.link-path');
        if (el) {
          const len = el.getTotalLength();
          let back = !!f.back;
          if (f.both) { back = !spawn.get(`${i}d`); spawn.set(`${i}d`, back); }
          const kind = PKT_KINDS.includes(f.kind) ? f.kind : 'req';
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('r', kind === 'ping' ? '3.5' : '5');
          c.setAttribute('class', `pkt pkt-${kind}`);
          L.packets.append(c);
          const speed = kind === 'slow' ? 55 : 150;
          packets.push({ f, path: el, len, t: 0, dur: clamp(len / speed, 0.5, kind === 'slow' ? 6 : 2.6), back, kind, circle: c, phase: 0 });
        }
      }
      spawn.set(i, acc);
    });
    packets = packets.filter((p) => {
      p.t += dt / p.dur;
      if (p.kind === 'fail' && p.t >= 0.62) { burst(p, 'fail'); p.circle.remove(); return false; }
      if (p.t >= 1) {
        if (p.f.bounce && p.phase === 0) { p.phase = 1; p.t = 0; p.back = !p.back; p.kind = p.f.backKind || 'res'; p.circle.setAttribute('class', `pkt pkt-${p.kind}`); }
        else { if (p.f.ok) burst(p, 'ok'); p.circle.remove(); return false; }
      }
      const u = p.back ? 1 - p.t : p.t;
      const pt = p.path.getPointAtLength(u * p.len);
      p.circle.setAttribute('cx', pt.x); p.circle.setAttribute('cy', pt.y);
      return true;
    });
  }

  function burst(p, kind) {
    const u = p.back ? 1 - Math.min(p.t, 1) : Math.min(p.t, 1);
    const pt = p.path.getPointAtLength(u * p.len);
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', `fx fx-${kind}`);
    g.setAttribute('transform', `translate(${pt.x},${pt.y})`);
    g.innerHTML = kind === 'fail' ? '<path d="M-5,-5 L5,5 M5,-5 L-5,5"/>' : '<circle r="6"/>';
    L.packets.append(g);
    setTimeout(() => g.remove(), 700);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (tween) {
      const k = ease(clamp((now - tween.start) / TWEEN_MS, 0, 1));
      for (const [key, [x, y]] of tween.from) {
        const o = key[0] === 'n' ? live.nodes.get(key.slice(2)) : live.groups.get(key.slice(2));
        o.px = lerp(x, o.tx, k); o.py = lerp(y, o.ty, k);
      }
      setVB({ x: lerp(vbFrom.x, vbTo.x, k), y: lerp(vbFrom.y, vbTo.y, k), w: lerp(vbFrom.w, vbTo.w, k), h: lerp(vbFrom.h, vbTo.h, k) });
      placeAll();
      if (k >= 1) {
        for (const key of tween.from.keys()) { const o = key[0] === 'n' ? live.nodes.get(key.slice(2)) : live.groups.get(key.slice(2)); delete o.tx; delete o.ty; }
        tween = null;
      }
    }
    if (!paused) {
      if (!reduced.matches) tickPackets(dt);
      if (tl && !(reduced.matches || tl.spec.static)) {
        const rate = tl.spec.rate || Math.max(1.4, (tl.geom.t1 - tl.geom.t0) / 6);
        if (tl.time < tl.geom.t1) tl.time = Math.min(tl.geom.t1, tl.time + dt * rate);
        else if (tl.spec.loop !== false && (tl.hold += dt) > 3.2) { tl.time = tl.geom.t0; tl.hold = 0; }
        renderTimeline();
      }
    }
    if (tween || (!paused && (live.flows.length || (tl && !tl.spec.static && !reduced.matches)))) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  // start the loop from idle; a running loop keeps its own clock
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }

  const ro = new ResizeObserver(() => { if (!tween) setVB(bounds(live)); });
  ro.observe(host);

  return {
    show,
    replay() {
      for (const p of packets) p.circle.remove();
      packets = [];
      if (tl && !tl.spec.static && !reduced.matches) { tl.time = tl.geom.t0; tl.hold = 0; renderTimeline(); }
      paused = false;
      loop();
    },
    setPaused(v) { paused = v; if (!v) loop(); },
    get paused() { return paused; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); host.innerHTML = ''; },
  };
}
