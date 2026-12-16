// One workbook per chapter: src/exercises/c<N>.js (and u.js for use cases) default-export { chapter, intro, exercises }.
import { chapters } from '../course.js';

const files = Object.values(import.meta.glob('./[cu]*.js', { eager: true, import: 'default' }));

export const sets = chapters.map((c) => {
  const f = files.find((s) => s.chapter === c.n);
  return { chapter: c, intro: f?.intro || '', exercises: f?.exercises || [] };
});
export const setByKey = new Map(sets.map((s) => [String(s.chapter.n), s]));
export const exKey = (set, e) => `${set.chapter.n}:${e.id}`;
