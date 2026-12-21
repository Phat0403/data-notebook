// Practice tab: a workbook per chapter. Auto-graded exercises check the answer in the browser; design
// exercises are self-checked against a model answer and rubric. Progress persists via store.exercise.
import { parts, LEVELS } from './course.js';
import { byId } from './lessons/index.js';
import { sets, setByKey, exKey } from './exercises/index.js';
import { TYPES, permutation, matchOptions, grade, formatNumber } from './exercises/grade.js';
import { esc } from './stage/stage.js';
import { icon } from './stage/icons.js';
import { store } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const solved = (st) => st?.s === 'right' || st?.s === 'done';
const locked = (st) => st?.s === 'right' || st?.s === 'revealed' || st?.s === 'done';
const chLabel = (c) => (c.n === 'U' ? 'Use cases' : `Chapter ${c.n}`);
const chNum = (c) => (c.n === 'U' ? '★' : String(c.n).padStart(2, '0'));
const paras = (h) => [].concat(h || []).map((p) => `<p>${p}</p>`).join('');
const stOf = (set, e) => store.exercise(exKey(set, e)) || {};

function tally(set) {
  let ok = 0, shown = 0;
  for (const e of set.exercises) { const st = stOf(set, e); if (solved(st)) ok++; else if (st.s === 'revealed') shown++; }
  return { ok, shown, n: set.exercises.length };
}

function nextExercise(set, lessonId) {
  return set.exercises.find(e => (!lessonId || e.ref.lesson === lessonId) && !locked(stOf(set, e)));
}

export function practiceLink(lesson) {
  const set = setByKey.get(String(lesson.chapter.n));
  if (!set?.exercises.length) return '';
  const next = nextExercise(set, lesson.id);
  const review = next || set.exercises.find(e => e.ref.lesson === lesson.id);
  const label = review ? `${next ? 'Practice' : 'Review'}: ${esc(review.title)}` : `Practice ${chLabel(set.chapter)}`;
  return `<a class="goals-practice" href="#/practice/${set.chapter.n}${review ? `/${review.id}` : ''}">${icon('Dumbbell')}<span>${label}</span>${icon('ArrowRight')}</a>`;
}

// ───────────────────────── overview ─────────────────────────

export function practiceIndex(app) {
  const ready = sets.filter((s) => s.exercises.length);
  const tot = ready.reduce((a, s) => { const t = tally(s); a.ok += t.ok; a.n += t.n; return a; }, { ok: 0, n: 0 });
  const next = ready.find(s => nextExercise(s));
  let out = `<div class="home practice-home"><section class="hero">
    <p class="eyebrow">${icon('Dumbbell')} Practice · ${tot.n} exercises in ${ready.length} workbooks</p>
    <h1>You read it. Now <em>work it out yourself.</em></h1>
    <p class="lead">Diagnose an incident, trace a write or size a system. Try an answer before opening the hint. Each exercise links to the lesson that explains it. Design problems include a model answer and a checklist for reviewing your own solution.</p>
    <div class="hero-cta">${next ? `<a class="btn btn-primary" href="#/practice/${next.chapter.n}/${nextExercise(next).id}">${icon('Play')} ${tot.ok ? 'Continue' : 'Start'}: ${chLabel(next.chapter)}</a>` : ''}<span class="hero-meta">${tot.ok} / ${tot.n} solved</span></div>
    <ul class="how ex-types">${Object.values(TYPES).map((t) => `<li>${icon(t.icon)}<span><b>${t.label}</b> — ${t.blurb}</span></li>`).join('')}</ul>
  </section><section class="roadmap" aria-label="Workbooks">`;
  for (const p of parts) {
    out += `<div class="road-part"><header><span class="part-n">Part ${p.n}</span><h2>${esc(p.title)}</h2><p>${esc(p.blurb)}</p></header><div class="road-chapters">`;
    for (const c of p.chapters) {
      const set = setByKey.get(String(c.n));
      if (!set.exercises.length) { out += `<article class="road-ch is-soon"><div class="road-ch-head"><span class="ch-n">${chNum(c)}</span><div><h3>${esc(c.title)}</h3><p>workbook in preparation</p></div></div></article>`; continue; }
      const t = tally(set);
      const mix = Object.entries(TYPES).map(([k, ty]) => [ty, set.exercises.filter((e) => e.type === k).length]).filter(([, n]) => n);
      out += `<article class="road-ch ex-set"><a href="#/practice/${c.n}"><div class="road-ch-head"><span class="ch-n">${chNum(c)}</span><div><h3>${esc(c.title)}</h3><p>${t.n} exercises · ${t.ok} solved${t.shown ? ` · ${t.shown} shown` : ''}</p></div></div>
        <span class="ex-bar" style="--p:${t.ok / t.n}"></span>
        <span class="ex-mix">${mix.map(([ty, n]) => `<span title="${ty.label}">${icon(ty.icon)}${n}</span>`).join('')}</span></a></article>`;
    }
    out += '</div></div>';
  }
  app.innerHTML = `${out}</section></div>`;
  document.title = 'Practice · Data Notebook';
  window.scrollTo(0, 0);
}

// ───────────────────────── workbook ─────────────────────────

function toc(cur) {
  let out = `<nav class="toc" aria-label="Workbooks"><a class="toc-back" href="#/practice">${icon('ArrowLeft')} All workbooks</a>`;
  for (const p of parts) {
    out += `<div class="toc-part"><div class="toc-part-title"><span class="part-n">Part ${p.n}</span>${esc(p.title)}</div>`;
    for (const c of p.chapters) {
      const set = setByKey.get(String(c.n));
      if (!set.exercises.length) continue;
      const t = tally(set);
      const head = `<span class="ch-n">${chNum(c)}</span><span class="ch-t">${esc(c.title)}</span><span class="ch-p">${t.ok}/${t.n}</span>`;
      if (set !== cur) { out += `<a class="toc-ch-link" href="#/practice/${c.n}">${head}</a>`; continue; }
      out += `<details class="toc-ch" open><summary>${head}</summary><ul>${set.exercises.map((e, i) => {
        const st = stOf(set, e);
        const ic = solved(st) ? 'CircleCheck' : st.s === 'revealed' ? 'Eye' : st.s === 'wrong' ? 'CircleX' : TYPES[e.type].icon;
        return `<li><a href="#/practice/${c.n}/${e.id}" class="ex-link is-${st.s || 'new'}">${icon(ic)}<span>${i + 1}. ${esc(e.title)}</span></a></li>`;
      }).join('')}</ul></details>`;
    }
    out += '</div>';
  }
  const all = sets.filter((s) => s.exercises.length).map(tally);
  const ok = all.reduce((a, t) => a + t.ok, 0), n = all.reduce((a, t) => a + t.n, 0);
  return `${out}</nav><div class="toc-progress"><span>Solved</span><b>${ok} / ${n}</b><i style="--p:${n ? ok / n : 0}"></i></div>`;
}

function score(set) {
  const t = tally(set);
  return `<i style="--p:${t.n ? t.ok / t.n : 0}"></i><span><b>${t.ok} / ${t.n}</b> solved${t.shown ? ` · ${t.shown} solution${t.shown > 1 ? 's' : ''} shown` : ''}</span>`;
}

function table(d) {
  if (!d) return '';
  return `<div class="compare-wrap"><table class="compare ex-data"><thead><tr>${d.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${d.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const orderOf = (e, st) => (Array.isArray(st.a) && st.a.length === e.items.length ? st.a : permutation(e.items.length, e.id));

function work(e, st) {
  const lock = locked(st), dis = lock ? ' disabled' : '';
  const reveal = st.s === 'right' || st.s === 'revealed';
  switch (e.type) {
    case 'choice':
    case 'multi': {
      const multi = e.type === 'multi';
      const right = new Set(multi ? e.answers : [e.answer]);
      const chosen = new Set(multi ? st.a || [] : st.a == null ? [] : [st.a]);
      return `<ol class="ex-options">${e.options.map((o, i) => {
        const cls = reveal ? (right.has(i) ? ' is-right' : chosen.has(i) ? ' is-wrong' : '') : '';
        return `<li><label class="ex-opt${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="${e.id}" value="${i}"${chosen.has(i) ? ' checked' : ''}${dis}><span>${o}</span></label></li>`;
      }).join('')}</ol>`;
    }
    case 'number':
      return `<label class="ex-num"><span>Your answer</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${esc(st.a ?? '')}"${dis}>${e.unit ? `<em>${esc(e.unit)}</em>` : ''}</label>`;
    case 'order': {
      const a = orderOf(e, st);
      return `<ol class="ex-order">${a.map((idx, pos) => `<li data-i="${idx}" data-pos="${pos}" class="${reveal ? (idx === pos ? 'is-right' : 'is-wrong') : ''}"><span class="ex-order-n">${pos + 1}</span><span>${e.items[idx]}</span>${lock ? '' : `<span class="ex-order-btns"><button type="button" data-move="-1" aria-label="Move up"${pos === 0 ? ' disabled' : ''}>${icon('ChevronUp')}</button><button type="button" data-move="1" aria-label="Move down"${pos === a.length - 1 ? ' disabled' : ''}>${icon('ChevronDown')}</button></span>`}</li>`).join('')}</ol>`;
    }
    case 'match': {
      const opts = matchOptions(e);
      return `<table class="ex-match"><tbody>${e.pairs.map(([left, right], i) => {
        const v = st.a?.[i];
        const cls = reveal && v ? (v === right ? 'is-right' : 'is-wrong') : '';
        return `<tr class="${cls}"><td>${left}</td><td><select aria-label="Answer for row ${i + 1}"${dis}><option value="">Choose…</option>${opts.map((o, k) => `<option value="${k}"${v === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></td></tr>`;
      }).join('')}</tbody></table>`;
    }
    case 'design':
      return `<textarea class="ex-draft" rows="8" placeholder="Write your design: the components, how data flows, the numbers you’d watch and the trade-offs you accept…"${st.s === 'done' ? ' readonly' : ''}>${esc(st.draft || '')}</textarea>`;
  }
  return '';
}

function solution(e, st) {
  let out = '';
  switch (e.type) {
    case 'choice': out = `<h4>Answer</h4><p>${e.options[e.answer]}</p>`; break;
    case 'multi': out = `<h4>True statements</h4><ul>${e.answers.map((i) => `<li>${e.options[i]}</li>`).join('')}</ul>`; break;
    case 'number': out = `<h4>Answer</h4><p class="ex-answer">${formatNumber(e.answer)}${e.unit ? ` ${esc(e.unit)}` : ''}${e.tolerance ? ` <small>(± ${formatNumber(e.tolerance)} accepted)</small>` : ''}</p>`; break;
    case 'order': out = `<h4>Correct order</h4><ol>${e.items.map((x) => `<li>${x}</li>`).join('')}</ol>`; break;
    case 'match': out = `<h4>Pairs</h4><table class="compare"><tbody>${e.pairs.map(([l, r]) => `<tr><td>${l}</td><td><b>${esc(r)}</b></td></tr>`).join('')}</tbody></table>`; break;
    case 'design': {
      const hit = new Set(st.rubric || []);
      out = `<h4>Model answer</h4>${paras(e.model)}<h4>Did your design cover…</h4><ul class="ex-rubric">${e.rubric.map((r, i) => `<li><label><input type="checkbox" value="${i}"${hit.has(i) ? ' checked' : ''}${st.s === 'done' ? ' disabled' : ''}><span>${r}</span></label></li>`).join('')}</ul>`;
      break;
    }
  }
  return `${out}${e.explain ? `<h4>Why</h4>${paras(e.explain)}` : ''}`;
}

function status(e, st) {
  if (st.s === 'right') return `<span class="ex-status is-right">${icon('CircleCheck')} Solved${st.tries > 1 ? ` · try ${st.tries}` : ''}</span>`;
  if (st.s === 'done') return `<span class="ex-status is-right">${icon('CircleCheck')} Done · ${(st.rubric || []).length}/${e.rubric.length} points</span>`;
  if (st.s === 'revealed') return `<span class="ex-status is-shown">${icon('Eye')} Solution shown</span>`;
  if (st.s === 'wrong') return `<span class="ex-status is-wrong">${icon('CircleX')} Not yet</span>`;
  return '';
}

function actions(e, st) {
  const b = (act, label, ic, primary) => `<button type="button" class="btn btn-sm${primary ? ' btn-primary' : ''}" data-act="${act}">${ic ? icon(ic) : ''}${label}</button>`;
  const hint = e.hint && !st.hint && !locked(st) ? b('hint', 'Hint', 'Lightbulb') : '';
  if (e.type === 'design') {
    if (st.s === 'done') return b('edit', 'Edit my answer', 'Pencil');
    if (st.s === 'compare') return b('done', 'Mark as done', 'Check', true) + hint;
    return b('compare', 'Compare with model answer', 'Eye', true) + hint;
  }
  if (locked(st)) return b('retry', 'Try again', 'RotateCcw');
  return b('check', 'Check', 'Check', true) + hint + b('reveal', 'Show solution', 'Eye');
}

function card(set, e, i) {
  const st = stOf(set, e), t = TYPES[e.type];
  const ref = e.ref && byId.get(e.ref.lesson);
  const showSol = st.s === 'right' || st.s === 'revealed' || st.s === 'compare' || st.s === 'done';
  const fb = st.s === 'wrong' ? `${st.msg} Try again, take a hint, or show the solution.` : st.msg && !st.s ? st.msg : st.s === 'right' ? 'Correct.' : '';
  return `<article class="ex" id="ex-${e.id}" data-id="${e.id}" data-state="${st.s || ''}">
    <header class="ex-head"><span class="ex-n">${i + 1}</span><span class="ex-type">${icon(t.icon)}${t.label}</span><span class="chip chip-${e.level}">${LEVELS[e.level]}</span>${status(e, st)}</header>
    <h2>${esc(e.title)}</h2>
    <div class="ex-prompt">${paras(e.prompt)}${table(e.data)}${e.code ? `<pre class="ex-code">${esc(e.code)}</pre>` : ''}</div>
    <div class="ex-work">${work(e, st)}</div>
    <p class="ex-feedback${st.s === 'right' ? ' is-right' : st.s === 'wrong' ? ' is-wrong' : ''}" role="status">${esc(fb)}</p>
    ${e.hint && st.hint && !showSol ? `<div class="callout callout-tip ex-hint">${icon('Lightbulb')}<div><b>Hint</b><p>${e.hint}</p></div></div>` : ''}
    ${showSol ? `<div class="ex-solution">${solution(e, st)}</div>` : ''}
    <footer class="ex-actions">${actions(e, st)}${ref ? `<a class="ex-ref" href="#/${ref.id}/${e.ref.step}">${icon('BookOpen')} Review: ${esc(ref.title)} · step ${e.ref.step}</a>` : ''}</footer>
  </article>`;
}

export function practiceSet(app, key, focusId) {
  const set = setByKey.get(key);
  if (!set?.exercises.length) return practiceIndex(app);
  const already = $('.practice', app)?.dataset.key === key;
  if (!already) {
    const c = set.chapter;
    const i = sets.indexOf(set);
    const prev = sets.slice(0, i).reverse().find((s) => s.exercises.length), next = sets.slice(i + 1).find((s) => s.exercises.length);
    const first = c.lessons[0] && byId.get(c.lessons[0]);
    app.innerHTML = `<div class="practice" data-key="${key}">
      <aside class="sidebar">${toc(set)}</aside>
      <main class="practice-main">
        <header class="lesson-head practice-head">
          <p class="crumbs"><a href="#/practice">Practice</a> / ${chLabel(c)}${c.pages ? ` · pp. ${esc(c.pages)}` : ''}</p>
          <h1>${esc(c.title)}</h1>
          <p class="summary">${set.intro || `${set.exercises.length} exercises on ${chLabel(c).toLowerCase()}.`}${first ? ` Stuck? <a href="#/${first.id}/1">Re-read the chapter</a>.` : ''}</p>
          <div class="practice-score">${score(set)}<button type="button" class="btn btn-sm" data-act="reset-all">${icon('Eraser')} Reset workbook</button></div>
        </header>
        ${set.exercises.map((e, k) => card(set, e, k)).join('')}
        <footer class="practice-foot">${prev ? `<a class="btn" href="#/practice/${prev.chapter.n}">${icon('ArrowLeft')} ${chLabel(prev.chapter)}</a>` : '<span></span>'}${next ? `<a class="btn btn-primary" href="#/practice/${next.chapter.n}">${chLabel(next.chapter)} workbook ${icon('ArrowRight')}</a>` : `<a class="btn btn-primary" href="#/practice">All workbooks ${icon('MapPin')}</a>`}</footer>
      </main>
    </div>`;
    wire(set);
  }
  document.title = `Practice · ${chLabel(set.chapter)} · Data Notebook`;
  const target = focusId && $(`#ex-${CSS.escape(focusId)}`);
  if (target) {
    // Web fonts can move a late exercise by several screens on first load.
    const hash = location.hash;
    const jump = () => {
      if (target.isConnected && location.hash === hash) target.scrollIntoView({ block: 'start', behavior: already ? 'smooth' : 'auto' });
    };
    if (already) jump();
    else requestAnimationFrame(() => document.fonts.ready.then(jump));
  } else if (!already) window.scrollTo(0, 0);
}

// ───────────────────────── interaction ─────────────────────────

function wire(set) {
  const main = $('.practice-main');
  const byIdEx = new Map(set.exercises.map((e, i) => [e.id, { e, i }]));
  const ctx = (el) => { const x = byIdEx.get(el.dataset.id); return { ...x, k: exKey(set, x.e), st: { ...stOf(set, x.e) } }; };

  const refresh = () => {
    $('.practice-score').innerHTML = `${score(set)}<button type="button" class="btn btn-sm" data-act="reset-all">${icon('Eraser')} Reset workbook</button>`;
    const scroll = $('.practice .toc').scrollTop;
    $('.practice .sidebar').innerHTML = toc(set);
    $('.practice .toc').scrollTop = scroll;
  };
  const repaint = (el, focusSel) => {
    const { e, i } = byIdEx.get(el.dataset.id);
    el.outerHTML = card(set, e, i);
    const fresh = $(`#ex-${CSS.escape(e.id)}`);
    (focusSel && fresh.querySelector(focusSel) || fresh.querySelector('.ex-actions .btn'))?.focus({ preventScroll: true });
    refresh();
  };

  function collect(e, el) {
    switch (e.type) {
      case 'choice': { const r = el.querySelector('input:checked'); return r ? +r.value : null; }
      case 'multi': return [...el.querySelectorAll('input:checked')].map((x) => +x.value);
      case 'number': return el.querySelector('.ex-num input').value.trim();
      case 'order': return [...el.querySelectorAll('.ex-order li')].map((li) => +li.dataset.i);
      case 'match': { const opts = matchOptions(e); return [...el.querySelectorAll('select')].map((s) => (s.value === '' ? null : opts[+s.value])); }
    }
    return null;
  }

  main.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-act="reset-all"]')) {
      if (!confirm('Clear every answer in this workbook?')) return;
      for (const e of set.exercises) store.setExercise(exKey(set, e), null);
      main.querySelectorAll('.ex').forEach((el) => { const { e, i } = byIdEx.get(el.dataset.id); el.outerHTML = card(set, e, i); });
      refresh();
      return;
    }
    const el = ev.target.closest('.ex');
    const btn = ev.target.closest('[data-act], [data-move]');
    if (!el || !btn) return;
    const { e, k, st } = ctx(el);
    if (btn.dataset.move) {
      const a = [...orderOf(e, st)], pos = +btn.closest('li').dataset.pos, to = pos + +btn.dataset.move;
      if (to < 0 || to >= a.length) return;
      [a[pos], a[to]] = [a[to], a[pos]];
      st.a = a; if (st.s === 'wrong') delete st.s; delete st.msg;
      store.setExercise(k, st);
      const sel = `[data-pos="${to}"] [data-move="${btn.dataset.move}"]:not(:disabled)`;
      return repaint(el, `${sel}, [data-pos="${to}"] [data-move]:not(:disabled)`);
    }
    switch (btn.dataset.act) {
      case 'check': {
        st.a = collect(e, el);
        const g = grade(e, st.a);
        if (g.invalid) { delete st.s; st.msg = g.msg; }
        else { st.s = g.ok ? 'right' : 'wrong'; st.msg = g.ok ? '' : g.msg; st.tries = (st.tries || 0) + 1; }
        break;
      }
      case 'hint': st.hint = true; break;
      case 'reveal': st.a = collect(e, el); st.s = 'revealed'; delete st.msg; break;
      case 'retry': // keep your last answer so you can adjust it
        store.setExercise(k, st.a == null ? null : { a: st.a });
        return repaint(el, e.type === 'number' ? '.ex-num input' : null);
      case 'compare': st.draft = el.querySelector('.ex-draft').value; st.s = 'compare'; break;
      case 'done':
        st.draft = el.querySelector('.ex-draft').value;
        st.rubric = [...el.querySelectorAll('.ex-rubric input:checked')].map((x) => +x.value);
        st.s = 'done';
        break;
      case 'edit': st.s = 'compare'; break;
      default: return;
    }
    store.setExercise(k, st);
    repaint(el, btn.dataset.act === 'check' && st.s === 'wrong' && e.type === 'number' ? '.ex-num input' : null);
  });

  // Editing an answer after a wrong check clears the verdict; drafts and rubric ticks save as you go.
  // Clear a numeric verdict while typing. Waiting until blur moves Check between pointerdown and click.
  main.addEventListener('input', (ev) => {
    const el = ev.target.closest('.ex');
    if (!el) return;
    const { e, k, st } = ctx(el);
    if (ev.target.closest('.ex-rubric')) { st.rubric = [...el.querySelectorAll('.ex-rubric input:checked')].map((x) => +x.value); store.setExercise(k, st); return; }
    if (e.type === 'design' || locked(st)) return;
    st.a = collect(e, el);
    if (st.s === 'wrong' || st.msg) { delete st.s; delete st.msg; el.dataset.state = ''; el.querySelector('.ex-feedback').textContent = ''; el.querySelector('.ex-feedback').className = 'ex-feedback'; el.querySelector('.ex-status')?.remove(); }
    store.setExercise(k, st);
  });
  let draftTimer = 0;
  main.addEventListener('input', (ev) => {
    if (!ev.target.matches('.ex-draft')) return;
    const el = ev.target.closest('.ex');
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { const { k, st } = ctx(el); st.draft = ev.target.value; store.setExercise(k, st); }, 300);
  });
  main.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('.ex-num input')) { ev.preventDefault(); ev.target.closest('.ex').querySelector('[data-act="check"]')?.click(); }
  });
}
