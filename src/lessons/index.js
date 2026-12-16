import { chapters, arrange } from '../course.js';

const mods = import.meta.glob('./[cu]*.js', { eager: true, import: 'default' });

export const lessons = new Map(Object.values(mods).map((l) => [l.id, l]));
const order = arrange([...lessons.values()]);

/** Lessons in course order, with their chapter attached. */
export const ordered = order.map((id) => {
  const chapter = chapters.find((c) => c.lessons.includes(id));
  return { ...lessons.get(id), chapter, index: chapter.lessons.indexOf(id) + 1, of: chapter.lessons.length };
});
export const byId = new Map(ordered.map((l) => [l.id, l]));
