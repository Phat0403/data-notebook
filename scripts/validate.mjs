// npm run check — static validation of course map + every lesson file.
// Fails on: broken scene references, unknown kinds/icons/tags, bad quiz/goal indexes, unbalanced HTML,
// and any book section of a started chapter that no lesson covers.
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { parts, chapters, arrange, LEVELS, TAGS } from '../src/course.js';
import { KIND, ICONS } from '../src/stage/icons.js';
import { TYPES, grade, correctAnswer, permutation } from '../src/exercises/grade.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dir = join(root, 'src/lessons');
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const PKT = new Set(['req', 'res', 'write', 'read', 'repl', 'event', 'fail', 'ping', 'slow']);
const TONES = new Set(['violet', 'blue', 'green', 'orange', 'red', 'teal', 'amber', 'pink', 'gray', 'paper', 'ink']);
const STATES = new Set(['down', 'dim', 'hot', 'focus']);
const MARKS = new Set(['new', 'hit', 'dead', 'ghost']);

const files = readdirSync(dir).filter((f) => /^[cu].*\.js$/.test(f));
const lessons = new Map();
for (const f of files) {
  const mod = await import(pathToFileURL(join(dir, f)).href);
  const l = mod.default;
  if (!l || l.id !== f.replace(/\.js$/, '')) { err(f, `default export id must equal file name`); continue; }
  lessons.set(l.id, l);
}

const chapterNs = new Set(chapters.map((c) => c.n));
for (const l of lessons.values()) {
  if (!chapterNs.has(l.chapter)) err(l.id, `chapter ${JSON.stringify(l.chapter)} is not in course.js`);
  if (typeof l.order !== 'number') err(l.id, 'order must be a number');
  const prefix = l.chapter === 'U' ? 'u-' : `c${l.chapter}-`;
  if (!l.id.startsWith(prefix)) err(l.id, `id must start with "${prefix}"`);
}
arrange([...lessons.values()]);
for (const c of chapters) {
  const orders = c.lessons.map((id) => lessons.get(id).order);
  if (new Set(orders).size !== orders.length) err(`chapter ${c.n}`, `duplicate lesson order values: ${orders.join(', ')}`);
}

function balanced(html, where) {
  const stack = [];
  for (const m of String(html).matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
    const [, close, tag, self] = m;
    if (self || tag === 'br') continue;
    if (!close) stack.push(tag);
    else if (stack.pop() !== tag) return err(where, `unbalanced <${tag}> in: ${html.slice(0, 80)}`);
  }
  if (stack.length) err(where, `unclosed <${stack.join(', ')}> in: ${html.slice(0, 80)}`);
}

function checkScene(sc, where) {
  if (!sc || typeof sc !== 'object') return err(where, 'scene missing');
  const nodes = sc.nodes || {}, groups = sc.groups || {};
  for (const [id, n] of Object.entries(nodes)) {
    if (!KIND[n.kind]) err(where, `node ${id}: unknown kind "${n.kind}"`);
    if (n.icon && !ICONS[n.icon]) err(where, `node ${id}: unknown icon "${n.icon}"`);
    if (typeof n.x !== 'number' || typeof n.y !== 'number') err(where, `node ${id}: x/y must be numbers`);
    if (n.tone && !TONES.has(n.tone)) err(where, `node ${id}: unknown tone "${n.tone}"`);
    if (n.state && !STATES.has(n.state)) err(where, `node ${id}: unknown state "${n.state}"`);
    for (const t of n.tags || []) if (typeof t === 'object' && t.tone && !TONES.has(t.tone)) err(where, `node ${id}: tag tone "${t.tone}"`);
    if (groups[id]) err(where, `id "${id}" used by both a node and a group`);
  }
  for (const [id, g] of Object.entries(groups)) {
    if (!Array.isArray(g.cells) || !g.cells.length) err(where, `group ${id}: cells must be a non-empty array`);
    if (typeof g.x !== 'number' || typeof g.y !== 'number') err(where, `group ${id}: x/y must be numbers`);
    for (const c of g.cells || []) if (typeof c === 'object') { if (c.mark && !MARKS.has(c.mark)) err(where, `group ${id}: mark "${c.mark}"`); if (c.tone && !TONES.has(c.tone)) err(where, `group ${id}: tone "${c.tone}"`); }
    if (g.tone && !TONES.has(g.tone)) err(where, `group ${id}: tone "${g.tone}"`);
  }
  const resolves = (ref) => {
    if (Array.isArray(ref)) return ref.length === 2 && ref.every((v) => typeof v === 'number');
    if (nodes[ref]) return true;
    const [gid, idx] = String(ref).split('.');
    if (!groups[gid]) return false;
    return idx == null || (Number.isInteger(+idx) && +idx >= 0 && +idx < groups[gid].cells.length);
  };
  for (const [id, l] of Object.entries(sc.links || {})) {
    if (!resolves(l.from)) err(where, `link ${id}: from "${l.from}" not found`);
    if (!resolves(l.to)) err(where, `link ${id}: to "${l.to}" not found`);
    if (l.tone && !TONES.has(l.tone)) err(where, `link ${id}: tone "${l.tone}"`);
  }
  for (const f of sc.flows || []) {
    if (!sc.links?.[f.link]) err(where, `flow on missing link "${f.link}"`);
    if (f.kind && !PKT.has(f.kind)) err(where, `flow kind "${f.kind}"`);
    if (f.backKind && !PKT.has(f.backKind)) err(where, `flow backKind "${f.backKind}"`);
  }
  for (const z of sc.zones || []) if (['x', 'y', 'w', 'h'].some((k) => typeof z[k] !== 'number')) err(where, `zone needs x,y,w,h`);
  for (const nt of sc.notes || []) if (typeof nt.text !== 'string' || typeof nt.x !== 'number') err(where, `note needs text,x,y`);
  const tl = sc.timeline;
  if (tl) {
    const lanes = new Set((tl.lanes || []).map((l) => l.id));
    if (!lanes.size) err(where, 'timeline has no lanes');
    for (const l of tl.lanes || []) { if (l.kind && !KIND[l.kind]) err(where, `lane ${l.id}: kind "${l.kind}"`); if (l.icon && !ICONS[l.icon]) err(where, `lane ${l.id}: icon "${l.icon}"`); }
    const [t0, t1] = tl.span || [0, 10];
    for (const [i, it] of (tl.items || []).entries()) {
      const w = `${where} timeline item ${i}`;
      const kinds = ['op', 'msg', 'bar', 'mark', 'note'].filter((k) => it[k] != null);
      if (kinds.length !== 1) err(w, `needs exactly one of op/msg/bar/mark/note`);
      if (typeof it.t !== 'number' || it.t < t0 || it.t > t1) err(w, `t=${it.t} outside span ${t0}–${t1}`);
      if (it.mark == null && !lanes.has(it.lane)) err(w, `lane "${it.lane}" not found`);
      if (it.msg != null && !lanes.has(it.to)) err(w, `msg target lane "${it.to}" not found`);
      if ((it.bar != null || it.msg != null) && it.t2 != null && (it.t2 < it.t || it.t2 > t1)) err(w, `t2=${it.t2} invalid`);
      if (it.bar != null && it.t2 == null) err(w, 'bar needs t2');
      if (it.tone && !TONES.has(it.tone)) err(w, `tone "${it.tone}"`);
    }
  }
}

for (const c of chapters) {
  for (const id of c.lessons) {
    const l = lessons.get(id);
    for (const k of ['title', 'summary', 'pages']) if (typeof l[k] !== 'string' || (k !== 'pages' && !l[k])) err(id, `missing ${k}`);
    if (typeof l.minutes !== 'number') err(id, 'minutes must be a number');
    if (c.n === 'U' && !(l.builds || []).length) err(id, 'use-case lessons need builds: [chapter numbers]');
    for (const n of l.builds || []) if (!chapterNs.has(n) || n === 'U') err(id, `builds references unknown chapter ${n}`);
    if (!LEVELS[l.level]) err(id, `level "${l.level}"`);
    for (const s of l.covers || []) if (!c.sections.includes(s)) err(id, `covers unknown section "${s}" (chapter ${c.n})`);
    if (c.sections.length && !(l.covers || []).length) err(id, 'covers is empty');
    const N = l.steps?.length || 0;
    if (N < 3) err(id, 'needs at least 3 steps');
    const mids = new Set((l.metrics || []).map((m) => m.id));
    for (const m of l.metrics || []) if (m.icon && !ICONS[m.icon]) err(id, `metric ${m.id}: icon "${m.icon}"`);
    for (const k of l.legend || []) { const key = Array.isArray(k) ? k[0] : k; if (!PKT.has(key)) err(id, `legend kind "${key}"`); }
    for (const g of l.goals || []) if (!(g.step >= 1 && g.step <= N)) err(id, `goal step ${g.step} out of range`);
    (l.steps || []).forEach((s, i) => {
      const where = `${id} step ${i + 1}`;
      for (const k of ['short', 'title']) if (!s[k]) err(where, `missing ${k}`);
      if (!TAGS[s.tag]) err(where, `tag "${s.tag}"`);
      if (!Array.isArray(s.body) || !s.body.length) err(where, 'body must be a non-empty array');
      for (const p of s.body || []) balanced(p, where);
      if (s.callout) { if (!['insight', 'tip', 'warn', 'book'].includes(s.callout.kind)) err(where, `callout kind "${s.callout.kind}"`); balanced(s.callout.text, where); }
      for (const k of Object.keys(s.metrics || {})) if (!mids.has(k)) err(where, `metric "${k}" not declared on lesson`);
      for (const k of [...(s.bad || []), ...(s.good || [])]) if (!mids.has(k)) err(where, `bad/good metric "${k}" not declared`);
      if (s.quiz) {
        const q = s.quiz;
        if (!Array.isArray(q.options) || q.options.length < 2) err(where, 'quiz needs ≥2 options');
        if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options?.length || 0))) err(where, 'quiz answer index out of range');
        if (!q.explain) err(where, 'quiz needs explain');
      }
      if (s.compare) for (const r of s.compare.rows) if (r.length !== s.compare.head.length) err(where, 'compare row length ≠ head length');
      checkScene(s.scene, where);
    });
    // HUD numbers: values carry forward and boxes stay hidden until their first value. Every metric must
    // appear before the recap, static text labels are not metrics, and the HUD must show numbers.
    // Never invent a value to satisfy these rules — use the book's figures or counts the diagram shows.
    const hasNum = (v) => typeof v === 'number' || /\d/.test(String(v ?? ''));
    for (const m of l.metrics || []) {
      const vals = (l.steps || []).map((s) => s.metrics?.[m.id]).map((v) => (v === '—' || v === '' ? null : v));
      const first = vals.findIndex((v) => v != null);
      if (first < 0) { err(id, `metric "${m.id}" never gets a value`); continue; }
      if (first >= N - 1) err(id, `metric "${m.id}" first appears in the recap; introduce it with its concept`);
      const set = vals.filter((v) => v != null);
      if (new Set(set.map(String)).size < 2 && !set.some(hasNum)) err(id, `metric "${m.id}" is a static text label — use a number that means something here`);
    }
    if ((l.metrics || []).length && !(l.steps || []).some((s) => Object.values(s.metrics || {}).some((v) => typeof v === 'number' || /\d/.test(String(v ?? ''))))) err(id, 'HUD shows no numbers at all — use the book’s figures');
    const lastStep = l.steps?.[N - 1];
    if (lastStep && lastStep.tag !== 'recap') err(id, 'last step must be tagged recap');
    if (lastStep && !lastStep.quiz) err(id, 'recap step needs a quiz');
  }
}

let pending = 0;
for (const p of parts) for (const c of p.chapters) {
  if (!c.lessons.length) { pending++; continue; }
  const covered = new Set(c.lessons.flatMap((id) => lessons.get(id)?.covers || []));
  const missing = c.sections.filter((s) => !covered.has(s));
  if (missing.length) err(`chapter ${c.n}`, `sections not covered by any lesson: ${missing.join(' | ')}`);
  const steps = c.lessons.reduce((s, id) => s + (lessons.get(id)?.steps.length || 0), 0);
  console.log(`  ch ${String(c.n).padStart(2)}  ${c.lessons.length} lessons, ${steps} steps, ${c.sections.length - missing.length}/${c.sections.length} sections covered`);
}

// ── Practice workbooks: src/exercises/c<N>.js and u.js ──
// Every exercise must be solvable by its own key, link to a real lesson step, and every book section of a
// chapter must be exercised at least once, so no part of a chapter goes unpractised.
const exDir = join(root, 'src/exercises');
const exFiles = readdirSync(exDir).filter((f) => /^(c\d+|u)\.js$/.test(f));
let exTotal = 0;
console.log('');
for (const f of exFiles) {
  const set = (await import(pathToFileURL(join(exDir, f)).href)).default;
  const c = chapters.find((x) => x.n === set?.chapter);
  const want = c ? (c.n === 'U' ? 'u.js' : `c${c.n}.js`) : null;
  if (!c || f !== want) { err(`exercises/${f}`, `chapter ${JSON.stringify(set?.chapter)} must match the file name (${want || 'unknown chapter'})`); continue; }
  const W = `exercises/${f}`;
  const list = set.exercises || [];
  exTotal += list.length;
  if (set.intro) balanced(set.intro, W);
  if (list.length < (c.n === 'U' ? 6 : 10)) err(W, `needs at least ${c.n === 'U' ? 6 : 10} exercises (has ${list.length})`);
  const ids = new Set(), types = new Map();
  for (const e of list) {
    const where = `${W} ${e.id || '(no id)'}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || '')) err(where, 'id must be a kebab-case slug');
    if (ids.has(e.id)) err(where, 'duplicate id'); ids.add(e.id);
    if (!TYPES[e.type]) { err(where, `type "${e.type}"`); continue; }
    types.set(e.type, (types.get(e.type) || 0) + 1);
    if (!LEVELS[e.level]) err(where, `level "${e.level}"`);
    if (!e.title) err(where, 'missing title');
    const prompt = [].concat(e.prompt || []);
    if (!prompt.length) err(where, 'missing prompt');
    for (const h of [...prompt, ...[].concat(e.hint || []), ...[].concat(e.explain || []), ...[].concat(e.model || [])]) balanced(h, where);
    if (e.data) { if (!e.data.head?.length) err(where, 'data.head missing'); for (const r of e.data.rows || []) if (r.length !== e.data.head.length) err(where, 'data row length ≠ head length'); }
    // sections: chapter workbooks name the book sections they exercise; use-case exercises reference a use-case lesson
    if (c.n === 'U') { if (e.sections?.length) err(where, 'use-case exercises have no sections'); }
    else { if (!e.sections?.length) err(where, 'sections is empty'); for (const s of e.sections || []) if (!c.sections.includes(s)) err(where, `unknown section "${s}" (chapter ${c.n})`); }
    const rl = e.ref && lessons.get(e.ref.lesson);
    if (!rl) err(where, `ref.lesson "${e.ref?.lesson}" not found`);
    else {
      if (!(Number.isInteger(e.ref.step) && e.ref.step >= 1 && e.ref.step <= rl.steps.length)) err(where, `ref.step ${e.ref.step} out of range (1–${rl.steps.length})`);
      if (rl.chapter !== c.n && c.n !== 'U') err(where, `ref.lesson ${rl.id} is not in chapter ${c.n}`);
    }
    if (e.type !== 'design' && !(Array.isArray(e.explain) ? e.explain.length : e.explain)) err(where, 'needs explain');
    const uniq = (xs) => new Set(xs.map(String)).size === xs.length;
    switch (e.type) {
      case 'choice':
        if (!(e.options?.length >= 3) || !uniq(e.options)) err(where, 'choice needs ≥3 distinct options');
        if (!(Number.isInteger(e.answer) && e.answer >= 0 && e.answer < (e.options?.length || 0))) err(where, 'answer index out of range');
        break;
      case 'multi':
        if (!(e.options?.length >= 4) || !uniq(e.options)) err(where, 'multi needs ≥4 distinct options');
        if (!e.answers?.length || !uniq(e.answers) || e.answers.some((i) => !(Number.isInteger(i) && i >= 0 && i < e.options.length))) err(where, 'answers must be distinct option indexes');
        else if (e.answers.length === e.options.length) err(where, 'every option is true — include at least one false statement');
        break;
      case 'number':
        if (!Number.isFinite(e.answer)) err(where, 'answer must be a finite number');
        if (e.tolerance != null && !(e.tolerance >= 0)) err(where, 'tolerance must be ≥ 0');
        break;
      case 'order':
        if (!(e.items?.length >= 4) || !uniq(e.items)) err(where, 'order needs ≥4 distinct items');
        break;
      case 'match':
        if (!(e.pairs?.length >= 3) || !uniq(e.pairs.map((p) => p[0]))) err(where, 'match needs ≥3 pairs with distinct left sides');
        else if (new Set(e.pairs.map((p) => p[1])).size < 2) err(where, 'match needs ≥2 distinct answers');
        break;
      case 'design':
        if (![].concat(e.model || []).length) err(where, 'design needs a model answer');
        if (!(e.rubric?.length >= 3)) err(where, 'design needs a rubric of ≥3 points');
        for (const r of e.rubric || []) balanced(r, where);
        break;
    }
    if (e.type !== 'design') {
      try {
        if (!grade(e, correctAnswer(e)).ok) err(where, 'its own answer key does not grade as correct');
        if (e.type === 'order' && grade(e, permutation(e.items.length, e.id)).ok) err(where, 'starts pre-solved');
      } catch (x) { err(where, `grading threw: ${x.message}`); }
    }
  }
  if (c.n === 'U') {
    const refd = new Set(list.map((e) => e.ref?.lesson));
    for (const id of c.lessons) if (!refd.has(id)) err(W, `use case ${id} has no exercise`);
  } else {
    const hit = new Set(list.flatMap((e) => e.sections || []));
    const miss = c.sections.filter((s) => !hit.has(s));
    if (miss.length) err(W, `sections never exercised: ${miss.join(' | ')}`);
  }
  if (!types.get('design')) err(W, 'needs at least one design exercise');
  if ([...types.keys()].filter((t) => t !== 'design').length < 3) err(W, 'use at least 3 different auto-graded types');
  console.log(`  ex ${String(c.n).padStart(2)}  ${list.length} exercises · ${[...types].map(([t, n]) => `${n} ${t}`).join(', ')}`);
}

if (errors.length) {
  console.error(`\n✗ ${errors.length} problem(s):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`\n✓ ${lessons.size} lessons valid · ${pending} chapter(s) not started · ${exTotal} exercises in ${exFiles.length} workbook(s)`);
