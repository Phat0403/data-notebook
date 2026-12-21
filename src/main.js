import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';

import { parts, chapters, LEVELS, TAGS } from './course.js';
import { ordered, byId, lessons } from './lessons/index.js';
import { createStage, LEGEND, esc } from './stage/stage.js';
import { icon } from './stage/icons.js';
import { store } from './store.js';
import { search } from './search.js';
import { practiceIndex, practiceSet, practiceLink } from './practice.js';

const app = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);

// ───────────────────────── chrome ─────────────────────────

const themeBtn = $('#toggle-theme');
const starLink = `<a class="star-link" href="https://github.com/Phat0403/data-notebook" target="_blank" rel="noopener noreferrer" aria-label="Star on GitHub: Data Notebook (opens in a new tab)" title="Star Data Notebook on GitHub (opens in a new tab)">${icon('Star')}<span>Star on GitHub</span></a>`;
themeBtn.insertAdjacentHTML('beforebegin', starLink);
const paintThemeBtn = () => { themeBtn.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'Sun' : 'Moon'); };
themeBtn.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
  store.setTheme(dark ? 'dark' : 'light');
  $('meta[name="theme-color"]').content = dark ? '#1c2421' : '#fbf8f1';
  paintThemeBtn();
});
paintThemeBtn();
$('#toggle-menu').innerHTML = icon('Menu');
$('#toggle-menu').addEventListener('click', () => document.body.classList.toggle('menu-open'));

// ───────────────────────── sidebar ─────────────────────────

function sidebar(currentId) {
  let out = '<nav class="toc" aria-label="Course contents">';
  for (const p of parts) {
    out += `<div class="toc-part"><div class="toc-part-title"><span class="part-n">Part ${p.n}</span>${esc(p.title)}</div>`;
    for (const c of p.chapters) {
      const ls = c.lessons.filter((id) => lessons.has(id));
      const open = ls.includes(currentId);
      out += `<details class="toc-ch"${open ? ' open' : ''}><summary><span class="ch-n">${c.n === 'U' ? '★' : String(c.n).padStart(2, '0')}</span><span class="ch-t">${esc(c.title)}</span><span class="ch-p">${ls.length ? `${store.doneCount(ls)}/${ls.length}` : 'soon'}</span></summary><ul>`;
      for (const id of ls) {
        const l = byId.get(id);
        out += `<li><a href="#/${id}/1" class="${id === currentId ? 'is-current' : ''}${store.isDone(id) ? ' is-done' : ''}">${icon(store.isDone(id) ? 'CircleCheck' : 'FileText')}<span>${esc(l.title)}</span></a></li>`;
      }
      out += '</ul></details>';
    }
    out += `</div>`;
  }
  const total = ordered.length, d = store.doneCount(ordered.map((l) => l.id));
  out += `</nav><div class="toc-progress"><span>Progress</span><b>${d} / ${total}</b><i style="--p:${total ? d / total : 0}"></i></div>`;
  return out;
}

// ───────────────────────── home / roadmap ─────────────────────────

function leaveLesson() { stage?.destroy(); stage = null; current = null; document.body.classList.remove('menu-open'); }

function home(scrollTo) {
  leaveLesson();
  const last = store.last();
  const lastL = last && byId.get(last.id);
  const first = ordered[0];
  let out = `<div class="home"><section class="hero">
    <p class="eyebrow">${icon('BookOpen')} Designing Data-Intensive Applications · Martin Kleppmann</p>
    <h1>Learn how data systems really work — <em>one step at a time.</em></h1>
    <p class="lead">Follow a request through a system. Predict what happens when a machine fails or traffic spikes, then check your reasoning in Practice. Chapters 1–11 follow the July 2016 early release. The six use cases apply those ideas to new design problems.</p>
    <div class="hero-cta">${lastL ? `<a class="btn btn-primary" href="#/${lastL.id}/${last.step}">${icon('Play')} Continue: ${esc(lastL.title)}</a>` : first ? `<a class="btn btn-primary" href="#/${first.id}/1">${icon('Play')} Start with Chapter 1</a>` : ''}
    <span class="hero-meta">${ordered.length} lessons · ${ordered.reduce((s, l) => s + l.steps.length, 0)} steps · ${chapters.filter((c) => c.n !== 'U').length} chapters</span></div>
    <ul class="how"><li>${icon('ArrowRight')}<span><b>Step through</b> with <kbd>←</kbd> <kbd>→</kbd> — the diagram changes with each idea.</span></li><li>${icon('Activity')}<span><b>Watch it run</b>: requests, writes and replication flow live. <kbd>Space</kbd> pauses, <kbd>R</kbd> replays.</span></li><li>${icon('ListChecks')}<span><b>Check yourself</b>: every lesson ends with a recap and a question.</span></li></ul>
  </section><section class="roadmap" aria-label="Roadmap">`;
  for (const p of parts) {
    out += `<div class="road-part" id="part-${p.id}"><header><span class="part-n">Part ${p.n}</span><h2>${esc(p.title)}</h2><p>${esc(p.blurb)}</p></header><div class="road-chapters">`;
    for (const c of p.chapters) {
      const ls = c.lessons.filter((id) => lessons.has(id));
      const covered = new Set(ls.flatMap((id) => byId.get(id).covers || []));
      const cov = c.sections.filter((s) => covered.has(s)).length;
      out += `<article class="road-ch${ls.length ? '' : ' is-soon'}"><div class="road-ch-head"><span class="ch-n">${c.n === 'U' ? '★' : String(c.n).padStart(2, '0')}</span><div><h3>${esc(c.title)}</h3><p>${c.pages ? `pp. ${c.pages} · ` : ''}${ls.length ? `${ls.length} lessons` : 'in preparation'}${c.sections.length ? ` · covers ${cov}/${c.sections.length} sections` : ''}</p></div></div>`;
      if (ls.length) {
        out += '<ol>';
        for (const id of ls) { const l = byId.get(id); out += `<li class="${store.isDone(id) ? 'is-done' : ''}"><a href="#/${id}/1">${icon(store.isDone(id) ? 'CircleCheck' : 'FileText')}<span>${esc(l.title)}</span><small>${l.steps.length} steps</small></a></li>`; }
        out += '</ol>';
      }
      out += '</article>';
    }
    out += '</div></div>';
  }
  out += `</section><footer class="home-foot">Built as a study companion to <i>Designing Data-Intensive Applications</i> (O’Reilly). Page numbers refer to the 2016 early-release edition.</footer></div>`;
  app.innerHTML = out;
  setNav(scrollTo ? 'cases' : 'home');
  if (scrollTo) $(`#part-${scrollTo}`)?.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
}

// ───────────────────────── lesson ─────────────────────────

let stage = null;
let current = null; // { lesson, step }

function lessonShell(l) {
  const metrics = l.metrics || [];
  const legend = (l.legend || []).map((k) => (Array.isArray(k) ? k : [k, LEGEND[k] || k]));
  return `<div class="lesson">
    <aside class="sidebar">${sidebar(l.id)}</aside>
    <main class="lesson-main">
      <header class="lesson-head">
        <p class="crumbs"><a href="#/">Part ${l.chapter.part.n}</a> / ${l.chapter.n === 'U' ? 'Use cases' : `Chapter ${l.chapter.n}`} · Lesson ${l.index} of ${l.of}</p>
        <div class="lesson-title-row"><h1>${esc(l.title)}</h1>
          <div class="chips"><span class="chip">${icon('Timer')} ${l.minutes} min</span><span class="chip chip-${l.level}">${icon('Signal')} ${LEVELS[l.level]}</span><span class="chip">${icon('ListChecks')} ${l.steps.length} steps</span>${l.pages ? `<span class="chip chip-book" title="Pages in the book">${icon('BookOpen')} pp. ${esc(l.pages)}</span>` : ''}</div></div>
        <p class="summary">${esc(l.summary)}</p>
        ${l.builds ? `<p class="builds"><span>Built from</span>${l.builds.map((n) => { const c = chapters.find((x) => x.n === n); const first = c.lessons[0]; return first ? `<a class="chip" href="#/${first}/1" title="${esc(c.title)}">Ch ${n} · ${esc(c.title)}</a>` : `<span class="chip" title="${esc(c.title)}">Ch ${n} · ${esc(c.title)}</span>`; }).join('')}</p>` : ''}
      </header>
      <section class="stage-card">
        <div class="stage-top">
          <div class="hud">${metrics.map((m) => `<div class="metric" data-m="${m.id}"><span>${icon(m.icon || 'Gauge')}${esc(m.label)}</span><b>—</b></div>`).join('')}</div>
          <div class="stage-ctrl"><button class="btn btn-sm" type="button" data-act="replay">${icon('RotateCcw')} Replay</button><button class="btn btn-sm" type="button" data-act="pause">${icon('Pause')} Pause</button></div>
        </div>
        <div class="stage" aria-live="off"></div>
        ${legend.length ? `<div class="legend">${legend.map(([k, label]) => `<span><i class="dot pkt-${k}"></i>${esc(label)}</span>`).join('')}</div>` : ''}
      </section>
      <nav class="stepper" aria-label="Steps in this lesson"><p><span>In this lesson</span><span class="stepper-pos"></span></p><ol>${l.steps.map((s, i) => `<li><a href="#/${l.id}/${i + 1}" data-step="${i + 1}"><i>${i + 1}</i><span>${esc(s.short)}</span></a></li>`).join('')}</ol></nav>
    </main>
    <aside class="panel">
      <article class="step-card"></article>
      <section class="goals"><h3>You’ll learn</h3><ul>${(l.goals || []).map((g) => `<li data-goal="${g.step}"><a href="#/${l.id}/${g.step}">${icon('Check', 'ic tick')}<span>${esc(g.text)}</span></a></li>`).join('')}</ul>${practiceLink(l)}</section>
    </aside>
  </div>`;
}

function fmt(v, m) {
  if (v == null) return '—';
  if (typeof v === 'string') return esc(v);
  const n = Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(v);
  return `${n}${m.unit ? `<small>${esc(m.unit)}</small>` : ''}`;
}

function stepCard(l, n) {
  const s = l.steps[n - 1], N = l.steps.length;
  const next = l.steps[n];
  const nextLesson = ordered[ordered.findIndex((x) => x.id === l.id) + 1];
  let out = `<header><span class="step-pos">Step ${n} / ${N}</span><span class="tag tag-${s.tag}">${TAGS[s.tag]}</span></header><h2>${esc(s.title)}</h2>`;
  out += (s.body || []).map((p) => `<p>${p}</p>`).join('');
  if (s.callout) out += `<div class="callout callout-${s.callout.kind}">${icon({ insight: 'Sparkles', tip: 'Lightbulb', warn: 'TriangleAlert', book: 'BookOpen' }[s.callout.kind] || 'Sparkles')}<div><b>${{ insight: 'Key idea', tip: 'Tip', warn: 'Watch out', book: 'From the book' }[s.callout.kind] || 'Note'}</b><p>${s.callout.text}</p></div></div>`;
  if (s.changes?.length) out += `<ul class="changes">${s.changes.map((c) => `<li class="ch-${{ '+': 'add', '~': 'mod', '-': 'del' }[c[0]] || 'mod'}">${esc(c)}</li>`).join('')}</ul>`;
  if (s.compare) out += `<div class="compare-wrap"><table class="compare"><thead><tr>${s.compare.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${s.compare.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (s.quiz) {
    const key = `${l.id}:${n}`, chosen = store.quizAnswer(key);
    out += `<div class="quiz" data-key="${key}"><p class="quiz-q">${icon('CircleAlert')} ${s.quiz.q}</p><ol>${s.quiz.options.map((o, i) => `<li><button type="button" data-opt="${i}" class="${chosen == null ? '' : i === s.quiz.answer ? 'is-right' : i === chosen ? 'is-wrong' : ''}"${chosen != null ? ' disabled' : ''}>${o}</button></li>`).join('')}</ol><p class="quiz-explain"${chosen == null ? ' hidden' : ''}>${s.quiz.explain}</p></div>`;
  }
  out += `<footer class="step-nav"><a class="btn" href="#/${l.id}/${Math.max(1, n - 1)}"${n === 1 ? ' aria-disabled="true"' : ''}>${icon('ArrowLeft')} Back</a>`;
  out += next ? `<a class="btn btn-primary" href="#/${l.id}/${n + 1}">Next: ${esc(next.short)} ${icon('ArrowRight')}</a>`
    : nextLesson ? `<a class="btn btn-primary" href="#/${nextLesson.id}/1">Next lesson ${icon('ArrowRight')}</a>` : `<a class="btn btn-primary" href="#/">Back to roadmap ${icon('MapPin')}</a>`;
  out += `</footer><p class="kbd-hint"><kbd>←</kbd><kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause</p>`;
  if (n === N) out += `<div class="recap-star">Was this lesson helpful? ${starLink}</div>`;
  return out;
}

function showStep(n) {
  const l = current.lesson;
  n = Math.min(Math.max(1, n), l.steps.length);
  const first = current.step == null;
  current.step = n;
  const s = l.steps[n - 1];
  const card = $('.step-card');
  card.innerHTML = stepCard(l, n);
  card.scrollTop = 0;
  if (!first) { card.classList.remove('flip'); card.getBoundingClientRect(); card.classList.add('flip'); }
  for (const m of l.metrics || []) {
    const el = $(`.metric[data-m="${m.id}"]`);
    // a value holds until a later step changes it; before its first value the box stays hidden
    let v = null;
    for (let i = n - 1; i >= 0 && v == null; i--) { const x = l.steps[i].metrics?.[m.id]; v = x == null || x === '' || x === '—' ? null : x; }
    el.hidden = v == null;
    const html = fmt(v, m);
    const b = el.querySelector('b');
    if (b.innerHTML !== html) { b.innerHTML = html; if (!first) { el.classList.remove('bump'); el.getBoundingClientRect(); el.classList.add('bump'); } }
    el.classList.toggle('is-bad', !!s.bad?.includes(m.id));
    el.classList.toggle('is-good', !!s.good?.includes(m.id));
  }
  document.querySelectorAll('.stepper a').forEach((a) => {
    const k = +a.dataset.step;
    a.classList.toggle('is-current', k === n);
    a.classList.toggle('is-past', k < n);
    if (k === n) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  $('.stepper-pos').textContent = `Step ${n} of ${l.steps.length}`;
  if (n === l.steps.length) store.markDone(l.id);
  const done = store.isDone(l.id);
  document.querySelectorAll('.goals li').forEach((li) => li.classList.toggle('is-reached', done || n >= +li.dataset.goal));
  store.setLast(l.id, n);
  stage.show(s.scene || {}, { instant: first });
  setPauseBtn();
  document.title = `${s.title} · ${l.title} · Data Notebook`;
}

function setPauseBtn() {
  const b = $('[data-act="pause"]');
  if (b) b.innerHTML = stage.paused ? `${icon('Play')} Play` : `${icon('Pause')} Pause`;
}

function openLesson(l, n) {
  if (current?.lesson.id !== l.id) {
    stage?.destroy();
    app.innerHTML = lessonShell(l);
    current = { lesson: l, step: null };
    stage = createStage($('.stage'));
    $('.stage-ctrl').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'replay') { stage.replay(); setPauseBtn(); }
      if (act === 'pause') { stage.setPaused(!stage.paused); setPauseBtn(); }
    });
    $('.step-card').addEventListener('click', onQuiz);
    window.scrollTo(0, 0);
  }
  document.body.classList.remove('menu-open');
  setNav(l.chapter.n === 'U' ? 'cases' : 'learn');
  showStep(n);
}

function onQuiz(e) {
  const btn = e.target.closest('[data-opt]');
  if (!btn) return;
  const box = btn.closest('.quiz');
  const s = current.lesson.steps[current.step - 1];
  const i = +btn.dataset.opt;
  store.setQuizAnswer(box.dataset.key, i);
  box.querySelectorAll('[data-opt]').forEach((b) => {
    const k = +b.dataset.opt;
    b.disabled = true;
    b.classList.toggle('is-right', k === s.quiz.answer);
    b.classList.toggle('is-wrong', k === i && i !== s.quiz.answer);
  });
  box.querySelector('.quiz-explain').hidden = false;
}

// ───────────────────────── router ─────────────────────────

function setNav(which) { document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === which)); }

function route() {
  const [, a, b, c] = location.hash.replace(/^#/, '').split('/');
  if (!a) return home();
  if (a === 'use-cases') return home('use-cases');
  if (a === 'practice') { leaveLesson(); setNav('practice'); return b ? practiceSet(app, b, c) : practiceIndex(app); }
  if (a === 'learn') { const last = store.last(); const l = (last && byId.get(last.id)) || ordered[0]; return l ? (location.hash = `#/${l.id}/${l.id === last?.id ? last.step : 1}`) : home(); }
  const l = byId.get(a);
  if (!l) return home();
  openLesson(l, parseInt(b, 10) || 1);
}

window.addEventListener('hashchange', route);

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (!current || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, dialog')) return;
  const l = current.lesson, n = current.step;
  if (e.key === 'ArrowRight' && n < l.steps.length) location.hash = `#/${l.id}/${n + 1}`;
  else if (e.key === 'ArrowLeft' && n > 1) location.hash = `#/${l.id}/${n - 1}`;
  else if (e.key === 'r' || e.key === 'R') { stage.replay(); setPauseBtn(); }
  else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); stage.setPaused(!stage.paused); setPauseBtn(); }
  else return;
});

// ───────────────────────── search ─────────────────────────

const dlg = $('#search');
const input = dlg.querySelector('input');
const list = dlg.querySelector('.search-results');
let hits = [], sel = 0;

function openSearch() { if (!dlg.open) { dlg.showModal(); input.select(); renderHits(); } }
$('#open-search').addEventListener('click', openSearch);
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

function renderHits() {
  hits = search(input.value);
  sel = 0;
  list.innerHTML = input.value.trim() && !hits.length ? '<li class="empty">Nothing found. Try a broader word.</li>'
    : !input.value.trim() ? '<li class="empty">Search lesson titles, steps and concepts.</li>'
    : hits.map((h, i) => `<li role="option" aria-selected="${i === sel}"><a href="${h.href}">${icon({ lesson: 'BookOpen', step: 'FileText', term: 'Hash', exercise: 'Dumbbell' }[h.kind])}<span><b>${esc(h.title)}</b><small>${esc(h.where)}</small></span><em>${h.kind}</em></a></li>`).join('');
}
input.addEventListener('input', renderHits);
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length);
    list.querySelectorAll('[role="option"]').forEach((li, i) => { li.setAttribute('aria-selected', String(i === sel)); if (i === sel) li.scrollIntoView({ block: 'nearest' }); });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (hits[sel]) { location.hash = hits[sel].href; dlg.close(); }
  }
});
list.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });

route();
