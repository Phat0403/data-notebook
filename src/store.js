// Progress in localStorage. Keys prefixed `dn:`.
const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: progress stays in memory */ } };

const done = new Set(read('dn:done', []));
const quiz = read('dn:quiz', {}); // lessonId:step → chosen index
const ex = read('dn:ex', {}); // chapter:exerciseId → { s: 'right'|'wrong'|'revealed'|'done', a, draft, rubric }

export const store = {
  isDone: (id) => done.has(id),
  markDone(id) { if (!done.has(id)) { done.add(id); write('dn:done', [...done]); } },
  doneCount: (ids) => ids.filter((id) => done.has(id)).length,
  last: () => read('dn:last', null),
  setLast: (id, step) => write('dn:last', { id, step }),
  quizAnswer: (key) => quiz[key],
  setQuizAnswer(key, i) { quiz[key] = i; write('dn:quiz', quiz); },
  exercise: (key) => ex[key],
  setExercise(key, v) { if (v) ex[key] = v; else delete ex[key]; write('dn:ex', ex); },
  theme: () => read('dn:theme', null),
  setTheme: (t) => write('dn:theme', t),
};
