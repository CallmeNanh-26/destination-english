// Builds practice questions, for the 7-Day Sprint (memorising definitions) and for any vocabulary word.
// Pure functions: the UI is in components/Drill.jsx.
//
// Question kinds: mcq | type | order | cloze | sentence | spot.
// Common fields: kind, label, prompt, hint, say (text read aloud), note (shown after answering), tag (type of exercise), ref (term or word key).

const pick = (a) => a[Math.floor(Math.random() * a.length)];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The scanned source has full-width punctuation and two joined words ("ofa", "ona"); compare and drill the clean form.
export const tidy = (s) =>
  String(s || '')
    .replace(/，\s*/g, ', ')
    .replace(/。/g, '.')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\b(of|on)a\b/g, '$1 a')
    .replace(/\s+/g, ' ')
    .trim();

const EDGE = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const CORE = /[\p{L}\p{N}][\p{L}\p{N}'-]*/u;
export const bare = (w) => tidy(w).toLowerCase().replace(EDGE, '');
const toWords = (s) => tidy(s).split(' ').map(bare).filter(Boolean);
export const sameText = (a, b) => toWords(a).join(' ') === toWords(b).join(' ');
export const accepts = (q, typed) => q.accept.some((a) => sameText(a, typed));

// Word-by-word comparison (longest common subsequence): which words are right, missing or extra.
export function diffWords(target, typed) {
  const a = tidy(target).split(' ').filter(bare);
  const b = tidy(typed).split(' ').filter(bare);
  const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) t[i][j] = bare(a[i]) === bare(b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const parts = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && bare(a[i]) === bare(b[j])) {
      parts.push({ w: a[i++], s: 'ok' });
      j++;
    } else if (j < b.length && (i >= a.length || t[i][j + 1] >= t[i + 1][j])) parts.push({ w: b[j++], s: 'extra' });
    else parts.push({ w: a[i++], s: 'miss' });
  }
  return { parts, accuracy: t[0][0] / Math.max(a.length, b.length, 1) };
}

const STOP = new Set(
  'a an the of in on at to for and or but is are was were be been has have had it its this that these those by with from as may can who which when what whether any not no her his him she he'.split(' '),
);

// ---------- question builders for one sentence ----------
export function cloze(sentence, ratio) {
  const tokens = tidy(sentence).split(' ');
  const all = tokens.map((_, i) => i).filter((i) => bare(tokens[i]));
  const content = all.filter((i) => !STOP.has(bare(tokens[i])));
  const n = Math.max(1, Math.round(all.length * ratio));
  // Meaningful words are hidden first; small words only join in at the harder levels.
  const hidden = new Set([...shuffle(content), ...shuffle(all.filter((i) => !content.includes(i)))].slice(0, n));
  return tokens.map((w, i) => {
    if (!hidden.has(i)) return { text: w };
    const [, pre, core, post] = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
    return { blank: core, pre, post };
  });
}

export function orderPieces(sentence) {
  const tokens = tidy(sentence).split(' ');
  const size = Math.max(1, Math.ceil(tokens.length / 8));
  const answer = [];
  for (let i = 0; i < tokens.length; i += size) answer.push(tokens.slice(i, i + size).join(' '));
  let pieces = shuffle(answer);
  for (let k = 0; k < 5 && pieces.join(' ') === answer.join(' '); k++) pieces = shuffle(answer);
  return { answer: answer.join(' '), pieces };
}

export const firstLetters = (sentence) =>
  tidy(sentence)
    .split(' ')
    .map((w) => w.replace(CORE, (m) => m[0] + '·'.repeat(Math.min(m.length - 1, 8))))
    .join(' ');

function mcq(answer, others, rest) {
  const options = shuffle([answer, ...others.slice(0, 3)]);
  return { kind: 'mcq', options, answer: options.indexOf(answer), ...rest };
}

// Take n questions: every term/word (ref) gets a turn before any repeats, and exercise types (tag) alternate. `head` gives some refs a handicap.
export function balanced(candidates, n, head = {}) {
  const refs = { ...head };
  const tags = {};
  const pool = shuffle(candidates);
  const out = [];
  while (pool.length && out.length < n) {
    let best = 0;
    let bestCost = Infinity;
    pool.forEach((q, i) => {
      const cost = (refs[q.ref] || 0) * 10 + (tags[q.tag] || 0) + (out.at(-1)?.ref === q.ref ? 3 : 0);
      if (cost < bestCost) [best, bestCost] = [i, cost];
    });
    const [q] = pool.splice(best, 1);
    refs[q.ref] = (refs[q.ref] || 0) + 1;
    tags[q.tag] = (tags[q.tag] || 0) + 1;
    out.push(q);
  }
  return out;
}

// ---------- 7-Day Sprint ----------
export const SPRINT_TAGS = [
  ['context', '🧩 Tình huống'],
  ['define', '🔎 Định nghĩa → thuật ngữ'],
  ['usage', '✏️ Điền thuật ngữ'],
  ['phrase', '🔑 Cụm từ khoá'],
  ['cloze', '🕳️ Điền chỗ trống'],
  ['order', '🔀 Xếp câu'],
  ['spot', '🕵️ Tìm từ sai'],
  ['dictation', '🎧 Nghe chép'],
  ['recall', '🧠 Viết lại cả câu'],
];

export function sprintCandidates(terms, allTerms, extra, tags) {
  const out = [];
  for (const t of terms) {
    const x = extra[t.id];
    const others = () => shuffle(allTerms.filter((o) => o.id !== t.id).map((o) => o.term));
    const add = (tag, q) =>
      tags.includes(tag) && out.push({ tag, ref: t.id, note: `${t.term}: ${t.vi}`, label: SPRINT_TAGS.find(([k]) => k === tag)[1], ...q });
    x.context.forEach((prompt) => add('context', mcq(t.term, others(), { prompt, hint: 'Tình huống này nói về thuật ngữ nào?' })));
    add('define', { kind: 'type', prompt: t.vi.replace(new RegExp(t.term, 'gi'), '…'), hint: `Gõ thuật ngữ tiếng Anh · bắt đầu bằng “${t.term[0]}”`, accept: [t.term] });
    add('define', mcq(t.term, others(), { prompt: tidy(t.definition).replace(new RegExp(t.term, 'gi'), '…'), hint: 'Định nghĩa này là của thuật ngữ nào?' }));
    x.usage.forEach(([q, a]) => add('usage', { kind: 'type', prompt: q, hint: 'Điền từ còn thiếu của một trong mười thuật ngữ', accept: a }));
    x.phrases.forEach(([en, vi]) => add('phrase', { kind: 'type', prompt: vi, hint: `Cụm trong định nghĩa “${t.term}”: ${firstLetters(en)}`, accept: [en] }));
    t.definitionSentences.forEach((s, i) => {
      const en = tidy(s.en);
      const base = { hint: s.vi, note: en };
      add('cloze', { kind: 'cloze', prompt: `Điền các từ còn thiếu (${t.term})`, tokens: cloze(en, 0.35), say: en, ...base });
      add('order', { kind: 'order', prompt: `Bấm các cụm theo đúng thứ tự (${t.term})`, ...orderPieces(en), say: en, ...base });
      add('dictation', { kind: 'sentence', prompt: 'Nghe rồi gõ lại cả câu', target: en, say: en, sayFirst: true, pass: 0.85, ...base });
      add('recall', { kind: 'sentence', prompt: `Viết lại câu định nghĩa của “${t.term}”`, target: en, pass: 0.85, ...base });
    });
    x.swaps.forEach(([i, right, wrong]) => {
      const en = tidy(t.definitionSentences[i].en);
      const tokens = en.split(' ');
      const at = tokens.findIndex((w) => bare(w) === right);
      tokens[at] = tokens[at]?.replace(CORE, wrong);
      add('spot', { kind: 'spot', prompt: `Một từ trong định nghĩa “${t.term}” đã bị đổi. Bấm vào từ sai.`, tokens, at, right, note: en });
    });
  }
  return out;
}

// ---------- any vocabulary word ----------
export const WORD_TAGS = [
  ['meaning', '🇻🇳 Chọn nghĩa'],
  ['word', '🔤 Chọn từ'],
  ['definition', '📘 Định nghĩa Anh'],
  ['spell', '⌨️ Gõ từ'],
  ['listen', '🎧 Nghe – viết'],
  ['gap', '✏️ Điền vào câu'],
  ['order', '🔀 Xếp câu'],
  ['colloc', '🔗 Collocation'],
];

// "take up (a hobby)" → "take up"; notes such as "(v)" are dropped for matching and typing.
export const headword = (w) => w.replace(/\s*\([^)]*\)/g, '').trim() || w;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Find the word as it appears in a sentence, allowing regular endings on the first word (look after → looked after).
export function findForm(w, sentence) {
  const [first, ...rest] = headword(w).split(/\s+/);
  const last = escape(first.slice(-1));
  const tail = rest.length ? '\\s+' + rest.map(escape).join('\\s+') : '';
  const heads = [escape(first), `${escape(first)}(?:s|es|d|ed|ing|${last}ed|${last}ing)`];
  if (first.length > 3 && /[ey]$/i.test(first)) heads.push(`${escape(first.slice(0, -1))}(?:ies|ied|ing)`);
  for (const head of heads) {
    const m = sentence.match(new RegExp(`(?<![\\p{L}'-])${head}${tail}(?![\\p{L}-])`, 'iu'));
    if (m) return m[0];
  }
  return null;
}

const list = (x) => (Array.isArray(x) ? x : [x]).filter((s) => typeof s === 'string' && s.trim());
// First letter plus one dash per missing letter: "look after" → "l _ _ _  a _ _ _ _"
const clip = (w) => w.split(/\s+/).map((x) => x[0] + ' _'.repeat(x.length - 1)).join('   ');

// items: [{ key, word }]; pool: words to draw wrong options from.
export function wordCandidates(items, pool, tags) {
  const out = [];
  for (const { key, word: v } of items) {
    const w = headword(v.w);
    const near = shuffle(pool.filter((x) => x.vi && x.vi !== v.vi && headword(x.w).toLowerCase() !== w.toLowerCase()));
    const samePos = near.filter((x) => x.pos === v.pos);
    const others = samePos.length >= 6 ? samePos : near;
    const add = (tag, q) =>
      tags.includes(tag) && out.push({ tag, ref: key, label: WORD_TAGS.find(([k]) => k === tag)[1], note: [v.w, v.ipa, v.vi || v.en].filter(Boolean).join(' · '), ...q });
    // The answer must not appear inside its own clue.
    const mask = (s) => s.replace(new RegExp(`(?<!\\p{L})${escape(w)}(?!\\p{L})`, 'giu'), '…');
    if (others.length >= 3) {
      // Words repeat across units, so the options are made unique first.
      const set = (k) => [...new Set(shuffle(others).map((x) => x[k]))].slice(0, 3);
      if (v.vi) {
        add('meaning', mcq(v.vi, set('vi'), { prompt: v.w, hint: 'Nghĩa nào đúng?', say: w }));
        add('word', mcq(v.w, set('w'), { prompt: mask(v.vi), hint: 'Từ tiếng Anh nào đúng?' }));
      }
      if (v.en) add('definition', mcq(v.w, set('w'), { prompt: mask(v.en), hint: 'Từ nào khớp với định nghĩa?' }));
    }
    const typable = !w.includes('/'); // "unproven / disprove" has no single spelling to type
    if (typable && (v.vi || v.en)) add('spell', { kind: 'type', prompt: mask(v.vi || v.en), hint: clip(w), accept: [w, v.w] });
    if (typable) add('listen', { kind: 'type', prompt: 'Nghe rồi gõ lại từ', say: w, sayFirst: true, accept: [w, v.w] });
    for (const raw of list(v.ex).slice(0, 3)) {
      const ex = raw.replace(/\s*\([^)]*[✗✓][^)]*\)/g, '').trim();
      const form = findForm(v.w, ex);
      if (form) add('gap', { kind: 'type', prompt: ex.replace(form, '_____'), hint: [v.vi || (v.en && mask(v.en)), clip(form)].filter(Boolean).join(' · '), accept: [form], note: ex });
      const n = ex.split(/\s+/).length;
      if (n >= 5 && n <= 24) add('order', { kind: 'order', prompt: `Xếp thành câu có “${w}”`, hint: v.vi || '', ...orderPieces(ex), say: ex, note: ex });
    }
    const col = list(v.col).map((c) => [c, findForm(v.w, c)]).filter(([c, f]) => f && c.length > f.length + 1);
    if (col.length) {
      const [c, f] = pick(col);
      add('colloc', { kind: 'type', prompt: c.replace(f, '_____'), hint: [v.vi, clip(f)].filter(Boolean).join(' · '), accept: [f], note: c });
    }
  }
  return out;
}
