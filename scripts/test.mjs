// Quick checks for learning progress and the review planner: `npm test`
import assert from 'node:assert/strict';

const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = v), removeItem: (k) => delete mem[k] };

const { planSessions, studyHabit, slotFor } = await import('../src/lib/plan.js');
const { dayKey } = await import('../src/lib/store.js');
const { unitProgress, bookProgress, streak } = await import('../src/lib/progress.js');
const { books, findUnit } = await import('../src/data/index.js');
const { createEmptyCard, fsrs, Rating } = await import('ts-fsrs');

// ---- progress ----
const vu = findUnit('b1-u03');
const gu = findUnit('b1-u01');
const st0 = { cards: {}, progress: {}, speaking: {}, activity: {} };
assert.equal(unitProgress(vu, st0).pct, 0, 'untouched unit is 0%');
const st1 = {
  ...st0,
  cards: Object.fromEntries(vu.content.vocab.map((v) => [`v:b1-u03:${v.w}`, { card: { reps: 1 } }])),
  progress: {
    ...Object.fromEntries(vu.content.reading.map((_, i) => [`b1-u03:reading-${i + 1}`, { done: true, score: 3, total: 6 }])),
    'b1-u03:listening-1': { done: true, score: 5, total: 5 },
    'b1-u03:ex-0': { done: false, values: { 0: 'x' } },
  },
};
const p1 = unitProgress(vu, st1);
assert.equal(p1.parts.find((x) => x.key === 'flash').n, vu.content.vocab.length, 'all flashcards learned');
assert.equal(p1.parts.find((x) => x.key === 'exercises').n, 0, 'an unfinished draft does not count as done');
assert.equal(p1.pct, Math.round(((1 + 1 + 1 / 5) / 5) * 100), 'unit % is the average of its parts');
const g = unitProgress(gu, { ...st0, progress: { 'b1-u01:theory': { done: true, score: 1, total: 0 } } });
assert.equal(g.pct, 50, 'grammar: theory is half of the unit');
const bp = bookProgress(books[0], st1);
assert.equal(bp.units.length, 42);
assert.equal(bp.next.meta.id, 'b1-u03', 'continue with the unit already started');
const today = new Date('2026-11-07T09:00:00');
const act = { [dayKey(new Date('2026-11-06'))]: { 20: 5 }, [dayKey(new Date('2026-11-05'))]: { 20: 5 }, [dayKey(new Date('2026-11-03'))]: { 9: 1 } };
assert.equal(streak(act, today), 2, 'streak counts back from yesterday when nothing yet today');
// ---- habit ----
const now = new Date('2026-11-04T10:00:00'); // Wednesday
const activity = {};
for (let i = 1; i <= 10; i++) {
  const d = new Date(now.getTime() - i * 86400000);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  activity[dayKey(d)] = weekend ? { 9: 25 } : { 21: 20, 22: 5 };
}
const habit = studyHabit(activity, now);
assert.equal(habit.weekday.hour, 21, 'weekday habit');
assert.equal(habit.weekend.hour, 9, 'weekend habit');
assert.equal(slotFor(new Date('2026-11-07'), { reviewMode: 'auto', reviewTime: '20:00' }, habit).time, '09:00');
assert.equal(slotFor(new Date('2026-11-07'), { reviewMode: 'fixed', reviewTime: '20:00' }, habit).time, '20:00');
assert.equal(studyHabit({}, now).all, null, 'no data -> no habit');

// ---- sessions ----
const f = fsrs({ request_retention: 0.9, enable_fuzz: false });
const mk = (reviewedDaysAgo, rating) => {
  let c = createEmptyCard(new Date(now.getTime() - (reviewedDaysAgo + 30) * 86400000));
  c = f.next(c, new Date(now.getTime() - (reviewedDaysAgo + 30) * 86400000), Rating.Good).card;
  c = f.next(c, new Date(now.getTime() - reviewedDaysAgo * 86400000), rating).card;
  return { card: c };
};
const cards = { overdue: { card: { ...mk(20, Rating.Good).card } }, soon: mk(0, Rating.Good), learning: mk(0, Rating.Again) };
cards.overdue.card.due = new Date(now.getTime() - 3600000);
const settings = { reviewMode: 'auto', reviewTime: '20:00' };
const { sessions } = planSessions(cards, settings, activity, 30, now);
console.log(sessions.map((s) => `${s.now ? 'NOW' : s.start.toLocaleString('vi-VN')} n=${s.n} recall=${Math.round(s.recall * 100)}% skip3d=${Math.round(s.recallIfSkipped * 100)}%`).join('\n'));
assert.ok(sessions[0].now && sessions[0].n >= 1, 'overdue card is due now');
for (const s of sessions.filter((s) => !s.now && s.start.getDate() !== now.getDate())) {
  const wk = s.start.getDay() === 0 || s.start.getDay() === 6;
  assert.equal(s.start.getHours(), wk ? 9 : 21, 'later sessions use the habit hour');
}
assert.ok(sessions.every((s) => s.recall > 0 && s.recall <= 1));

// ---- terminology units ----
const { termBooks } = await import('../src/data/index.js');
for (const tu of termBooks.flatMap((b) => b.units)) {
  const c = tu.content;
  const words = c.vocab.map((v) => v.w);
  assert.equal(new Set(words).size, words.length, `${tu.id}: headwords unique`);
  for (const v of c.vocab) assert.ok(v.vi && v.zh && v.en && v.viDef, `${tu.id}: ${v.w} has vi/zh/en/viDef`);
  for (const s of c.exercises)
    for (const it of s.items) {
      if (it.t === 'gap') assert.equal(it.q.split('___').length, 2, `${tu.id}: one blank in "${it.q}"`);
      if (it.t === 'mcq') assert.ok(it.a >= 0 && it.a < it.o.length, `${tu.id}: mcq answer index`);
      if (it.t === 'match') assert.equal(new Set(it.pairs.map((p) => p[1])).size, it.pairs.length, `${tu.id}: match answers unique`);
    }
  const tp = unitProgress(tu, { cards: {}, progress: { [`${tu.id}:quiz`]: { done: true, best: 0.9, score: 9, total: 10 } }, speaking: {}, activity: {} });
  assert.equal(tp.parts.find((x) => x.key === 'quiz').n, 1, 'quiz >= 80% counts as done');
  console.log(`${tu.id}: ${c.vocab.length} terms, ${c.exercises.length} exercise sections`);
}

// ---- drills ----
const D = await import('../src/lib/drills.js');
const { ACADEMIC_TERMS } = await import('../src/data/academicWriting.js');
const { ACADEMIC_DRILLS } = await import('../src/data/academicDrills.js');
assert.ok(D.sameText('overview ofa journal', 'Overview of a journal.'), 'scan typos and punctuation do not count');
assert.equal(D.diffWords('a b c d', 'a c d').accuracy, 0.75);
assert.equal(D.findForm('look after', 'She looked after him.'), 'looked after');
assert.equal(D.findForm('carry out', 'It was carried out.'), 'carried out');
assert.equal(D.findForm('art', 'We start now.'), null);
for (const t of ACADEMIC_TERMS) {
  const x = ACADEMIC_DRILLS[t.id];
  const def = D.tidy(t.definition).toLowerCase();
  for (const [en] of x.phrases) assert.ok(def.includes(en), `${t.id}: phrase "${en}" is in the definition`);
  for (const [i, right] of x.swaps) assert.ok(D.tidy(t.definitionSentences[i].en).split(' ').some((w) => D.bare(w) === right), `${t.id}: "${right}" in sentence ${i}`);
  for (const [q] of x.usage) assert.equal(q.split('___').length, 2);
}
const checkQuestion = (q) => {
  assert.ok(q.prompt && q.ref && q.label, JSON.stringify(q));
  if (q.kind === 'mcq') assert.ok(new Set(q.options).size === 4 && q.options[q.answer], JSON.stringify(q));
  if (q.kind === 'order') assert.ok(D.sameText([...q.pieces].sort().join(' ').split(' ').sort().join(' '), q.answer.split(' ').sort().join(' ')) && q.pieces.length >= 3, q.answer);
  if (q.kind === 'cloze') assert.ok(q.tokens.some((t) => t.blank));
  if (q.kind === 'spot') assert.ok(q.at >= 0 && D.bare(q.tokens[q.at]) !== q.right);
  if (q.kind === 'type') assert.ok(q.accept[0]);
};
const sprintQs = D.sprintCandidates(ACADEMIC_TERMS, ACADEMIC_TERMS, ACADEMIC_DRILLS, D.SPRINT_TAGS.map(([k]) => k));
sprintQs.forEach(checkQuestion);
const { allUnits } = await import('../src/data/index.js');
const everyWord = allUnits.flatMap((u) => (u.content?.vocab || []).map((v) => ({ key: `${u.id}|${v.w}`, word: v })));
const sample = everyWord.filter((_, i) => i % 5 === 0);
const wordQs = D.wordCandidates(sample, everyWord.map((x) => x.word), D.WORD_TAGS.map(([k]) => k));
wordQs.forEach(checkQuestion);
assert.equal(new Set(D.balanced(wordQs, 20).map((q) => q.ref)).size, 20, 'every word gets a turn before repeats');
// A word saved without any details still gets an exercise.
assert.equal(D.wordCandidates([{ key: 'n:x', word: { w: 'x-ray' } }], [], D.WORD_TAGS.map(([k]) => k)).length, 1);
const gaps = wordQs.filter((q) => q.tag === 'gap').length;
console.log(`drills: ${sprintQs.length} sprint questions; ${wordQs.length} for ${sample.length} words (${gaps} gaps)`);
console.log('All checks passed');
