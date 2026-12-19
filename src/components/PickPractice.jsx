// Review by choice: pick words from any source (own words first) and practise them with flashcards, mixed drills or AI exercises.
import { useMemo, useState } from 'react';
import { allUnits, books, termBooks } from '../data/index.js';
import { ACADEMIC_TERMS } from '../data/academicWriting.js';
import { hasKey, makeTranslationTasks, makeWordExercises } from '../lib/ai';
import { lookupAndSave } from '../lib/dict';
import { balanced, wordCandidates, WORD_TAGS } from '../lib/drills';
import { addCard, gradePractice } from '../lib/srs';
import { useStore } from '../lib/store';
import { academicAsWord, noteAsWord } from '../lib/words';
import CardViewer from './CardViewer.jsx';
import { DrillRound, TagChips } from './Drill.jsx';
import ExerciseSection from './Exercise.jsx';
import NoteForm from './NoteForm.jsx';
import { GROUPS, vocabCardId } from './Vocab.jsx';

const SHOWN = 200; // rows drawn at once; search or pick a unit to narrow the list

const unitLabels = Object.fromEntries(
  [...books, ...termBooks].flatMap((b) => b.units.map((u) => [u.id, u.kind === 'term' ? `Thuật ngữ · Chương ${u.no}` : `${b.id.toUpperCase()} Unit ${u.no}`])),
);

const unitWords = uniqueByKey(allUnits
  .filter((u) => u.content?.vocab)
  .flatMap((u) =>
    u.content.vocab.map((v) => ({
      key: vocabCardId(u.id, v.w),
      source: u.id,
      type: u.kind === 'term' ? 'terms' : 'book',
      label: unitLabels[u.id],
      group: GROUPS[v.g],
      word: v,
      add: () => addCard(vocabCardId(u.id, v.w), 'vocab', `${u.id}|${v.w}`, u.id),
    })),
  ));

// Some units list a word twice (e.g. as topic vocabulary and in word formation); both share one review card.
function uniqueByKey(list) {
  return [...new Map(list.map((x) => [x.key, x]).reverse()).values()].reverse();
}
const sprintWords = ACADEMIC_TERMS.map((t) => ({
  key: `aw:${t.id}`,
  source: 'sprint',
  type: 'sprint',
  label: '7-Day Sprint',
  word: academicAsWord(t),
  add: () => addCard(`aw:${t.id}`, 'academic', t.id, 'academic-writing'),
}));

export default function PickPractice() {
  const notebook = useStore((s) => s.notebook);
  const cards = useStore((s) => s.cards);
  const [type, setType] = useState(() => (Object.keys(notebook).length ? 'mine' : 'book'));
  const [unit, setUnit] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState(() => new Set());
  const [adding, setAdding] = useState(false);
  const [activity, setActivity] = useState(null); // null | 'flash' | 'drill' | 'ai'
  const [looking, setLooking] = useState('');

  const mine = useMemo(
    () =>
      Object.values(notebook)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((n) => ({ key: `n:${n.id}`, source: 'notebook', type: 'mine', label: 'Từ mình thêm', word: noteAsWord(n), note: n, add: () => addCard(`n:${n.id}`, 'note', n.id, n.unit) })),
    [notebook],
  );
  const pool = useMemo(() => [...mine, ...sprintWords, ...unitWords], [mine]);
  // Weak: forgotten after being learned, or still shaky after a few reviews.
  const isWeak = (p) => cards[p.key]?.card.lapses > 0 || (cards[p.key]?.card.reps > 1 && cards[p.key].card.stability < 2);

  const inType = (p) => type === 'all' || (type === 'weak' ? isWeak(p) : p.type === type);
  const text = q.trim().toLowerCase();
  const visible = pool.filter((p) => inType(p) && (!unit || p.source === unit) && (!text || `${p.word.w} ${p.word.vi || ''} ${p.word.zh || ''}`.toLowerCase().includes(text)));
  const chosen = pool.filter((p) => picked.has(p.key));
  const noMeaning = chosen.filter((p) => p.note && !p.word.vi);
  const units = allUnits.filter((u) => u.content?.vocab && (type === 'terms' ? u.kind === 'term' : type === 'book' && u.kind === 'vocab'));

  const toggle = (key) =>
    setPicked((s) => {
      const n = new Set(s);
      n.has(key) ? n.delete(key) : n.add(key);
      return n;
    });

  async function fillMeanings() {
    for (const [i, p] of noMeaning.entries()) {
      setLooking(`Đang tra ${i + 1}/${noMeaning.length}: ${p.note.text}`);
      const { warning } = await lookupAndSave(p.note.text, p.note.context, p.note.unit);
      if (warning) return setLooking(`Dừng ở “${p.note.text}”: ${warning}`);
    }
    setLooking('✓ Đã tra xong nghĩa');
  }

  if (activity) {
    return (
      <>
        <div><button className="btn small" onClick={() => setActivity(null)}>← Chọn lại từ</button></div>
        {activity === 'flash' && <CardViewer items={chosen.map((p) => ({ id: p.key, item: { label: p.label, word: p.word } }))} />}
        {activity === 'drill' && <WordDrills items={chosen} pool={pool.map((p) => p.word)} />}
        {activity === 'ai' && <AiTasks words={chosen.map((p) => p.word)} />}
      </>
    );
  }

  return (
    <>
      <div className="card stack">
        <div className="row small">
          {[
            ['mine', `📒 Từ mình thêm (${mine.length})`],
            ['weak', `🩹 Từ hay quên (${pool.filter(isWeak).length})`],
            ['book', '📚 Destination'],
            ['sprint', '📘 7-Day Sprint'],
            ['terms', '🧠 Thuật ngữ'],
            ['all', 'Tất cả'],
          ].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={type === k} className={'chip' + (type === k ? ' on' : '')} onClick={() => { setType(k); setUnit(''); }}>{label}</button>
          ))}
        </div>
        <div className="row">
          {units.length > 0 && (
            <select className="select" aria-label="Chọn bài" style={{ maxWidth: 280 }} value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="">Tất cả các bài</option>
              {units.map((u) => <option key={u.id} value={u.id}>{unitLabels[u.id]} · {u.content.title}</option>)}
            </select>
          )}
          <input className="input" style={{ flex: 1, minWidth: 160 }} placeholder="Tìm từ…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="btn" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Đóng' : '+ Thêm từ mới'}</button>
        </div>
        {adding && (
          <NoteForm
            autoFocus
            onSaved={(id) => {
              // A word added here is chosen straight away.
              setPicked((s) => new Set([...s, `n:${id}`]));
              setType('mine');
              setUnit('');
            }}
          />
        )}
        <div className="row small">
          <button className="btn small" disabled={!visible.length} onClick={() => setPicked((s) => new Set([...s, ...visible.map((p) => p.key)]))}>Chọn tất cả ({visible.length})</button>
          <button className="btn small" disabled={!visible.length} onClick={() => setPicked((s) => new Set([...s, ...[...visible].sort(() => Math.random() - 0.5).slice(0, 10).map((p) => p.key)]))}>🎲 10 từ ngẫu nhiên</button>
          <button className="btn small" disabled={!picked.size} onClick={() => setPicked(new Set())}>Bỏ chọn</button>
          <span className="spacer" />
          <strong>Đã chọn {chosen.length} từ</strong>
        </div>
        <div style={{ maxHeight: 380, overflow: 'auto', borderTop: '1px solid var(--border)' }}>
          {visible.slice(0, SHOWN).map((p) => (
            <label key={p.key} className="unit-row" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={picked.has(p.key)} onChange={() => toggle(p.key)} />
              <strong>{p.word.w}</strong>
              <span className="muted small" style={{ flex: 1 }}>{p.word.vi || <em>chưa có nghĩa</em>}</span>
              <span className="badge">{type === 'book' && p.group ? p.group : p.label}</span>
            </label>
          ))}
          {visible.length > SHOWN && <p className="muted small" style={{ padding: 12 }}>Đang hiện {SHOWN}/{visible.length} từ. Gõ vào ô tìm hoặc chọn bài để thu hẹp.</p>}
          {!visible.length && (
            <p className="muted" style={{ padding: 12 }}>
              {type === 'mine' && !mine.length ? 'Bạn chưa thêm từ nào. Bấm “+ Thêm từ mới”, hoặc nút “✎ Thêm từ” nổi ở góc màn hình.' : type === 'weak' ? 'Chưa có từ nào hay quên.' : 'Không có từ nào.'}
            </p>
          )}
        </div>
      </div>
      {noMeaning.length > 0 && (
        <div className="row small">
          <span className="muted">{noMeaning.length} từ đã chọn chưa có nghĩa nên sẽ ít dạng bài hơn.</span>
          {hasKey() && <button className="btn small" disabled={looking.startsWith('Đang')} onClick={fillMeanings}>✨ Tra nghĩa giúp mình</button>}
        </div>
      )}
      {looking && <div className="muted small" role="status">{looking}</div>}
      <div className="row">
        <button className="btn primary" disabled={!chosen.length} onClick={() => setActivity('drill')}>🎯 Bài tập trộn</button>
        <button
          className="btn primary"
          disabled={!chosen.length}
          onClick={() => {
            // Grading needs an SRS card; picked words join the schedule from now on.
            chosen.forEach((p) => p.add());
            setActivity('flash');
          }}
        >
          🃏 Flashcard
        </button>
        <button className="btn primary" disabled={!chosen.length || !hasKey()} onClick={() => setActivity('ai')}>✨ AI ra đề mới</button>
        {!hasKey() && <span className="muted small">Cần Gemini key để AI ra đề.</span>}
      </div>
    </>
  );
}

function WordDrills({ items, pool }) {
  const [tags, setTags] = useState(WORD_TAGS.map(([k]) => k));
  const [size, setSize] = useState(20);
  const [round, setRound] = useState(null);
  const available = useMemo(() => wordCandidates(items, pool, tags), [items, pool, tags]);

  const start = () => setRound({ id: Date.now(), qs: balanced(wordCandidates(items, pool, tags), size) });

  if (round) {
    return (
      <DrillRound
        key={round.id}
        questions={round.qs}
        exitLabel="← Đổi dạng bài"
        onFirstAnswer={(q, ok) => {
          if (!ok) items.find((p) => p.key === q.ref)?.add();
          gradePractice(q.ref, ok);
        }}
        onRestart={start}
        onExit={() => setRound(null)}
      />
    );
  }
  return (
    <div className="card stack">
      <h3 style={{ margin: 0 }}>Bài tập trộn · {items.length} từ</h3>
      <div className="row small"><strong>Dạng bài:</strong><TagChips tags={WORD_TAGS} on={tags} onChange={setTags} /></div>
      <div className="row small">
        <strong>Số câu:</strong>
        {[10, 20, 40].map((n) => <button key={n} type="button" className={'chip' + (size === n ? ' on' : '')} onClick={() => setSize(n)}>{n}</button>)}
        <span className="muted">có {available.length} câu phù hợp</span>
      </div>
      <p className="muted small" style={{ margin: 0 }}>Câu sai sẽ quay lại trong lượt này, và từ đó được đưa vào lịch ôn.</p>
      <div><button className="btn primary" disabled={!available.length} onClick={start}>Bắt đầu</button></div>
    </div>
  );
}

const AI_KINDS = {
  mixed: ['Trộn nhiều dạng', 'Trắc nghiệm, điền từ, sửa lỗi và dịch câu', 'Câu mới do AI viết. Làm xong bấm “Kiểm tra”; riêng câu dịch thì bấm “Chấm bằng AI”.'],
  translate: ['Chỉ dịch câu', 'Dịch câu Việt → Anh', 'Dùng các từ đã chọn. Bấm “Chấm bằng AI” ở từng câu để được sửa lỗi và gợi ý cách nói hay hơn.'],
};

function AiTasks({ words }) {
  const [kind, setKind] = useState('mixed');
  const [count, setCount] = useState(8);
  const [set, setSet] = useState(null); // { id, kind, items }
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  async function generate() {
    setBusy(true);
    setErr('');
    setStatus('');
    try {
      // Cap the list so the prompt stays short; shuffle so big selections still vary each time.
      const list = [...words].sort(() => Math.random() - 0.5).slice(0, 25).map((w) => (w.vi ? `${w.w} (${w.vi})` : w.w));
      const items = kind === 'mixed' ? await makeWordExercises(list, count, setStatus) : (await makeTranslationTasks(list, count)).map((t) => ({ t: 'tr', ...t }));
      setSet({ id: Date.now(), kind, items });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div className="small"><strong>Từ đã chọn ({words.length}):</strong> {words.slice(0, 30).map((w) => w.w).join(' · ')}{words.length > 30 && ' …'}</div>
        <div className="row small">
          {Object.entries(AI_KINDS).map(([k, [label]]) => <button key={k} type="button" className={'chip' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>{label}</button>)}
        </div>
        <div className="row">
          <span className="small">Số câu:</span>
          {[4, 8, 12].map((n) => <button key={n} type="button" className={'chip' + (count === n ? ' on' : '')} onClick={() => setCount(n)}>{n}</button>)}
          <button className="btn primary" disabled={busy} onClick={generate}>{busy ? 'AI đang ra đề…' : set ? '🔄 Ra đề mới' : '✨ Ra đề'}</button>
        </div>
        {busy && status && <div className="muted small" role="status">{status}</div>}
        {err && <div className="alert bad">{err}</div>}
      </div>
      {set && <ExerciseSection key={set.id} section={{ title: AI_KINDS[set.kind][1], instruction: AI_KINDS[set.kind][2], items: set.items }} source="Ôn tập tự chọn – AI ra đề" />}
    </div>
  );
}
