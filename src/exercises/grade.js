// Pure helpers shared by the Practice tab and `npm run check` (which grades every exercise against its own key).

export const TYPES = {
  choice: { label: 'Choose one', icon: 'CircleDot', blurb: 'pick the one answer that holds up.' },
  multi: { label: 'Select all', icon: 'SquareCheckBig', blurb: 'tick every statement that is true — and none that isn’t.' },
  number: { label: 'Calculate', icon: 'Calculator', blurb: 'work out a figure, often with the book’s own numbers.' },
  order: { label: 'Put in order', icon: 'ListOrdered', blurb: 'arrange the steps of a mechanism or a story.' },
  match: { label: 'Match', icon: 'Link2', blurb: 'pair each scenario with the idea that explains it.' },
  design: { label: 'Design', icon: 'PencilRuler', blurb: 'write your own design, then compare with a model answer.' },
};

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Stable shuffle of 0..n-1 seeded by a string; never the identity when n > 1, so nothing starts pre-solved. */
export function permutation(n, seed) {
  const p = [...Array(n).keys()];
  let h = hash(seed);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  if (n > 1 && p.every((v, i) => v === i)) p.push(p.shift());
  return p;
}

/** The labels a match exercise offers in each row's dropdown: right-hand sides, deduplicated, shuffled. */
export function matchOptions(e) {
  const uniq = [...new Set(e.pairs.map((p) => p[1]))];
  return permutation(uniq.length, `${e.id}:options`).map((i) => uniq[i]);
}

/** Parses "345000", "345,000", "345k", "1.2M", "63.4%". Returns NaN for anything else. */
export function parseNumber(s) {
  const m = String(s ?? '').replace(/[\s,_]/g, '').replace(/%$/, '').match(/^([-+]?(?:\d+\.?\d*|\.\d+))([kKMB]?)$/);
  return m ? Number(m[1]) * ({ k: 1e3, K: 1e3, M: 1e6, B: 1e9 }[m[2]] || 1) : NaN;
}

export const formatNumber = (v) => (Number.isInteger(v) ? v.toLocaleString('en-US') : String(v));

/**
 * Grades an answer. Answer shapes: choice → option index; multi → index array; number → typed string;
 * order → item indices in the order shown; match → chosen label per row.
 * Returns { ok, msg } — `invalid: true` when the answer is incomplete and should not count as an attempt.
 */
export function grade(e, a) {
  switch (e.type) {
    case 'choice':
      if (a == null) return { ok: false, invalid: true, msg: 'Pick an option first.' };
      return { ok: a === e.answer, msg: 'Not this one.' };
    case 'multi': {
      if (!a?.length) return { ok: false, invalid: true, msg: 'Tick at least one statement.' };
      const want = new Set(e.answers);
      const hits = a.filter((i) => want.has(i)).length, wrong = a.length - hits;
      return { ok: hits === want.size && !wrong, msg: `${hits} of ${want.size} true statements picked${wrong ? `, plus ${wrong} that ${wrong === 1 ? 'is' : 'are'} not true` : ''}.` };
    }
    case 'number': {
      const v = parseNumber(a);
      if (Number.isNaN(v)) return { ok: false, invalid: true, msg: 'Enter a number, e.g. 1200, 1,200 or 1.2k.' };
      const diff = Math.abs(v - e.answer);
      if (diff <= (e.tolerance || 0) + 1e-9 * Math.max(1, Math.abs(e.answer))) return { ok: true, msg: '' };
      return { ok: false, msg: diff <= Math.abs(e.answer) * 0.1 ? 'Close — check your rounding or units.' : 'Not quite.' };
    }
    case 'order': {
      if (!Array.isArray(a) || a.length !== e.items.length) return { ok: false, invalid: true, msg: 'Arrange every item.' };
      const k = a.filter((v, i) => v === i).length;
      return { ok: k === a.length, msg: `${k} of ${a.length} in the right place.` };
    }
    case 'match': {
      if (!Array.isArray(a) || a.length !== e.pairs.length || a.some((x) => !x)) return { ok: false, invalid: true, msg: 'Pick an answer for every row.' };
      const k = a.filter((x, i) => x === e.pairs[i][1]).length;
      return { ok: k === a.length, msg: `${k} of ${a.length} rows right.` };
    }
    default:
      return { ok: false, invalid: true, msg: '' };
  }
}

/** The answer that grades as correct — used by the validator to prove every key is solvable. */
export function correctAnswer(e) {
  switch (e.type) {
    case 'choice': return e.answer;
    case 'multi': return [...e.answers];
    case 'number': return String(e.answer);
    case 'order': return e.items.map((_, i) => i);
    case 'match': return e.pairs.map((p) => p[1]);
    default: return null;
  }
}
