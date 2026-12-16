// Client-side search over lessons, steps and marked terms (<span class="term">…</span>).
import { ordered } from './lessons/index.js';
import { sets } from './exercises/index.js';

const fold = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const strip = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);

const SYN = {
  db: ['database'], lsm: ['log', 'structured'], wal: ['write', 'ahead'], '2pc': ['two', 'phase', 'commit'], '2pl': ['two', 'phase', 'locking'],
  mvcc: ['multi', 'version'], ssi: ['serializable', 'snapshot'], cdc: ['change', 'data', 'capture'], rpc: ['remote', 'procedure'],
  oltp: ['transaction', 'processing'], olap: ['analytic'], p99: ['percentile'], sla: ['service', 'level'], hdfs: ['distributed', 'filesystem'],
};

let index = null;

function build() {
  index = [];
  for (const l of ordered) {
    const where = `Ch ${l.chapter.n} · ${l.title}`;
    index.push({ kind: 'lesson', title: l.title, sub: l.summary, href: `#/${l.id}/1`, where: `Chapter ${l.chapter.n}`, w: words(`${l.title} ${l.summary}`), weight: 8 });
    const terms = new Map();
    l.steps.forEach((s, i) => {
      const body = strip([...(s.body || []), s.callout?.text || ''].join(' '));
      index.push({ kind: 'step', title: s.title, sub: body.slice(0, 120), href: `#/${l.id}/${i + 1}`, where, w: words(`${s.title} ${s.short} ${body}`), tw: words(s.title), weight: 3 });
      for (const m of (s.body || []).join(' ').matchAll(/<span class="term">(.*?)<\/span>/g)) {
        const t = strip(m[1]).trim();
        if (!terms.has(fold(t))) terms.set(fold(t), { t, step: i + 1 });
      }
    });
    for (const { t, step } of terms.values()) index.push({ kind: 'term', title: t, sub: '', href: `#/${l.id}/${step}`, where, w: words(t), weight: 10 });
  }
  for (const s of sets) {
    const where = `Practice · ${s.chapter.n === 'U' ? 'Use cases' : `Chapter ${s.chapter.n}`}`;
    for (const e of s.exercises) index.push({ kind: 'exercise', title: e.title, sub: '', href: `#/practice/${s.chapter.n}/${e.id}`, where, w: words(`${e.title} ${strip([].concat(e.prompt).join(' '))}`), tw: words(e.title), weight: 2 });
  }
}

export function search(q) {
  if (!index) build();
  const want = words(q);
  if (!want.length) return [];
  const out = [];
  for (const e of index) {
    let score = 0, ok = true;
    for (const w of want) {
      const alts = [w, ...(SYN[w] || [])];
      const hit = e.w.some((x) => alts.some((a) => x.startsWith(a)));
      if (!hit) { ok = false; break; }
      score += e.weight + (e.tw?.some((x) => x.startsWith(w)) ? 4 : 0) + (e.w.includes(w) ? 2 : 0);
    }
    if (ok) out.push({ ...e, score });
  }
  out.sort((a, b) => b.score - a.score);
  const seen = new Set();
  return out.filter((e) => (seen.has(e.href + e.kind) ? false : seen.add(e.href + e.kind))).slice(0, 30);
}
