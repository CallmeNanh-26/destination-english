// Quick quiz for terminology units: multiple choice in several directions, plus a typing mode.
// A wrong answer puts the term into spaced review (FSRS "Again"), so mistakes come back soon.
import { useMemo, useState } from 'react';
import { Rating } from 'ts-fsrs';
import { addCard, grade } from '../lib/srs';
import { getState, saveProgress, useStore } from '../lib/store';
import { normalize, shuffle } from '../lib/text.jsx';
import { SpeakBtn, vocabCardId } from './Vocab.jsx';

const MODES = [
  ['mix', '🎲 Trộn các kiểu'],
  ['en2vi', 'Anh → Việt'],
  ['vi2en', 'Việt → Anh'],
  ['def2en', 'Định nghĩa Anh → thuật ngữ'],
  ['zh2en', 'Trung → Anh'],
  ['type', '⌨️ Gõ thuật ngữ'],
];
const MCQ_MODES = ['en2vi', 'vi2en', 'def2en', 'zh2en'];

// Accepted typed answers: the full term, the term without its bracket, the abbreviation in brackets, spaces for hyphens.
function accepted(w) {
  const out = new Set([w]);
  const m = w.match(/^(.*?)\s*\((.*?)\)\s*$/);
  if (m) {
    out.add(m[1]);
    out.add(m[2]);
  }
  for (const x of [...out]) out.add(x.replace(/-/g, ' '));
  return [...out].map(normalize);
}

function makeQuestion(v, mode, pool) {
  const others = shuffle(pool.filter((x) => x.w !== v.w)).slice(0, 3);
  const opts = shuffle([v, ...others]);
  const base = { v, mode, opts, answer: opts.indexOf(v) };
  if (mode === 'en2vi') return { ...base, prompt: v.w, hint: 'Chọn nghĩa tiếng Việt đúng', show: (x) => x.vi, speak: true };
  if (mode === 'vi2en') return { ...base, prompt: v.vi, hint: v.viDef, show: (x) => x.w };
  if (mode === 'def2en') return { ...base, prompt: v.en, hint: 'Thuật ngữ nào khớp với định nghĩa này?', show: (x) => x.w };
  if (mode === 'zh2en') return { ...base, prompt: v.zh, hint: v.zhDef, show: (x) => x.w };
  return { v, mode: 'type', prompt: v.vi, hint: v.viDef };
}

export default function TermQuiz({ unit }) {
  const [mode, setMode] = useState('mix');
  const [size, setSize] = useState(10);
  const [round, setRound] = useState(null); // { qs, i, picks, typed }
  const best = useStore((s) => s.progress[`${unit.id}:quiz`]?.best);

  function start(list = unit.vocab, retry = false) {
    const words = shuffle(list).slice(0, size === 'all' ? list.length : size);
    const qs = words.map((v) => makeQuestion(v, mode === 'mix' ? MCQ_MODES[Math.floor(Math.random() * 4)] : mode, unit.vocab));
    setRound({ qs, i: 0, results: [], picked: null, typed: '', retry });
  }

  if (!round) {
    return (
      <div className="card stack">
        <h3 style={{ margin: 0 }}>🎯 Trắc nghiệm thuật ngữ</h3>
        <div className="row small">
          <strong>Kiểu câu hỏi:</strong>
          {MODES.map(([k, label]) => (
            <span key={k} className={'chip' + (mode === k ? ' on' : '')} onClick={() => setMode(k)}>{label}</span>
          ))}
        </div>
        <div className="row small">
          <strong>Số câu:</strong>
          {[10, 20, 'all'].map((n) => (
            <span key={n} className={'chip' + (size === n ? ' on' : '')} onClick={() => setSize(n)}>
              {n === 'all' ? `Tất cả (${unit.vocab.length})` : n}
            </span>
          ))}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Câu trả lời sai sẽ tự được đưa vào <strong>Ôn tập</strong> để thuật toán đường cong lãng quên nhắc lại sớm.
          Đạt từ 80% trở lên thì phần Trắc nghiệm của chương được tính là hoàn thành.
          {best != null && <> Kết quả tốt nhất: <strong>{Math.round(best * 100)}%</strong>.</>}
        </p>
        <div>
          <button className="btn primary" onClick={() => start()}>Bắt đầu</button>
        </div>
      </div>
    );
  }

  const { qs, i, results } = round;
  if (i >= qs.length) {
    const score = results.filter((r) => r.ok).length;
    const wrong = results.filter((r) => !r.ok).map((r) => r.v);
    return (
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Kết quả: {score}/{qs.length} ({Math.round((score / qs.length) * 100)}%)</h3>
        {wrong.length > 0 ? (
          <>
            <div className="muted small">Các thuật ngữ cần xem lại (đã đưa vào Ôn tập):</div>
            {wrong.map((v) => (
              <div key={v.w} className="vocab-item" style={{ padding: '6px 0' }}>
                <strong>{v.w}</strong> · {v.zh} · <span className="muted">{v.vi}</span>
              </div>
            ))}
          </>
        ) : (
          <div>🎉 Bạn trả lời đúng hết!</div>
        )}
        <div className="row">
          {wrong.length > 0 && <button className="btn primary" onClick={() => start(wrong, true)}>Làm lại các câu sai</button>}
          <button className="btn" onClick={() => start()}>Làm lượt mới</button>
          <button className="btn ghost" onClick={() => setRound(null)}>Đổi kiểu câu hỏi</button>
        </div>
      </div>
    );
  }

  const q = qs[i];
  const done = round.picked !== null;
  const isRight = done && (q.mode === 'type' ? accepted(q.v.w).includes(normalize(round.typed)) : round.picked === q.answer);

  function answer(picked) {
    if (done) return;
    const ok = q.mode === 'type' ? accepted(q.v.w).includes(normalize(round.typed)) : picked === q.answer;
    if (!ok) {
      const id = vocabCardId(unit.id, q.v.w);
      addCard(id, 'vocab', `${unit.id}|${q.v.w}`, unit.id);
      grade(id, Rating.Again);
    }
    setRound((r) => ({ ...r, picked, results: [...r.results, { v: q.v, ok }] }));
  }

  function next() {
    const last = i + 1 >= qs.length;
    if (last) {
      const score = round.results.filter((r) => r.ok).length;
      const prevBest = getState().progress[`${unit.id}:quiz`]?.best || 0;
      // Retrying only the missed terms does not count towards the best score.
      const best = round.retry ? prevBest : Math.max(prevBest, score / qs.length);
      saveProgress(unit.id, 'quiz', score, qs.length, { best });
    }
    setRound((r) => ({ ...r, i: r.i + 1, picked: null, typed: '' }));
  }

  return (
    <div className="card stack">
      <div className="row small">
        <span className="muted">Câu {i + 1}/{qs.length}</span>
        <span className="spacer" />
        <span className="muted">Đúng {results.filter((r) => r.ok).length}</span>
        <button className="btn ghost small" onClick={() => setRound(null)}>✕ Thoát</button>
      </div>
      <div className="progress"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <div style={{ textAlign: 'center', padding: '12px 0' }}>
        <div className="flash-big" style={{ fontSize: q.mode === 'def2en' ? '1.1rem' : '1.5rem', lineHeight: 1.4 }}>
          {q.prompt} {q.speak && <SpeakBtn text={q.prompt} />}
        </div>
        {q.hint && <div className="muted small" style={{ marginTop: 6 }}>{q.hint}</div>}
      </div>

      {q.mode === 'type' ? (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            done ? next() : round.typed.trim() && answer(0);
          }}
        >
          <input
            className={'input' + (done ? (isRight ? ' right' : ' wrong') : '')}
            style={{ flex: 1 }}
            autoFocus
            placeholder="Gõ thuật ngữ tiếng Anh…"
            value={round.typed}
            disabled={done}
            onChange={(e) => setRound((r) => ({ ...r, typed: e.target.value }))}
          />
          {!done && <button className="btn primary" type="submit">Kiểm tra</button>}
        </form>
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {q.opts.map((o, k) => {
            let cls = 'btn';
            if (done && k === q.answer) cls += ' quiz-right';
            else if (done && k === round.picked) cls += ' quiz-wrong';
            return (
              <button key={k} className={cls} style={{ textAlign: 'left', justifyContent: 'flex-start', width: '100%', whiteSpace: 'normal' }} onClick={() => answer(k)}>
                {String.fromCharCode(65 + k)}. {q.show(o)}
              </button>
            );
          })}
        </div>
      )}

      {done && (
        <div className={isRight ? 'tip' : 'warn'}>
          {isRight ? '✅ Chính xác! ' : '❌ Chưa đúng. '}
          <strong>{q.v.w}</strong> · {q.v.zh} · {q.v.vi}
          <div className="small" style={{ marginTop: 4 }}>{q.v.viDef}</div>
        </div>
      )}
      {done && (
        <div>
          <button className="btn primary" autoFocus onClick={next}>
            {i + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp →'}
          </button>
        </div>
      )}
    </div>
  );
}
