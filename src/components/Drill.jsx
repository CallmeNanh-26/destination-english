// One-question-at-a-time practice. DrillCard shows and checks a question from lib/drills.js; DrillRound runs a set,
// brings every missed question back later in the same round, and lists what to look at again.
import { useEffect, useState } from 'react';
import { accepts, bare, diffWords, sameText } from '../lib/drills';
import { speak } from '../lib/speech';

const FIELD = { autoCapitalize: 'off', autoComplete: 'off', autoCorrect: 'off', spellCheck: false };

export function DrillCard({ q, onResult, onNext, nextLabel = 'Câu tiếp →' }) {
  const [value, setValue] = useState(q.kind === 'cloze' ? {} : q.kind === 'order' ? [] : '');
  const [ok, setOk] = useState(null); // null until checked
  const done = ok !== null;
  const diff = q.kind === 'sentence' && done ? diffWords(q.target, value) : null;

  useEffect(() => {
    if (q.sayFirst) speak(q.say, 0.8);
  }, [q]);

  function finish(v) {
    if (done) return;
    let good;
    if (q.kind === 'mcq') good = v === q.answer;
    else if (q.kind === 'spot') good = v === q.at;
    else if (q.kind === 'type') good = accepts(q, v);
    else if (q.kind === 'order') good = sameText(v.map((i) => q.pieces[i]).join(' '), q.answer);
    else if (q.kind === 'cloze') good = q.tokens.every((t, i) => !t.blank || bare(v[i] || '') === bare(t.blank));
    else good = diffWords(q.target, v).accuracy >= q.pass;
    setValue(v);
    setOk(good);
    onResult(good);
  }

  function submit(e) {
    e.preventDefault();
    // In a fill-in text, Enter moves to the next empty blank first.
    const empty = [...e.currentTarget.querySelectorAll('input')].find((x) => !x.value.trim());
    if (empty) empty.focus();
    else finish(value);
  }
  const ready = q.kind === 'cloze' ? Object.values(value).some((x) => x.trim()) : q.kind === 'order' ? value.length === q.pieces.length : typeof value === 'string' && value.trim();

  return (
    <div className="stack">
      <div className="row small">
        <span className="badge v">{q.label}</span>
        {q.again > 0 && <span className="badge">làm lại</span>}
        <span className="spacer" />
        {q.say && (q.sayFirst || done) && (
          <>
            <button type="button" className="btn small" onClick={() => speak(q.say, 0.6)}>🐢 Chậm</button>
            <button type="button" className="btn small" onClick={() => speak(q.say, 0.9)}>🔊 Nghe</button>
          </>
        )}
      </div>
      <div className="drill-prompt">{q.prompt}</div>
      {q.hint && <div className="muted drill-hint">{q.hint}</div>}

      {q.kind === 'mcq' &&
        q.options.map((o, i) => (
          <button key={i} type="button" disabled={done} className={'drill-opt' + (done && i === q.answer ? ' right' : done && i === value ? ' wrong' : '')} onClick={() => finish(i)}>
            {o}
          </button>
        ))}

      {q.kind === 'spot' && (
        <div className="drill-text">
          {q.tokens.map((t, i) => (
            <button key={i} type="button" disabled={done} className={'drill-word' + (done && i === q.at ? ' right' : done && i === value ? ' wrong' : '')} onClick={() => finish(i)}>
              {t}
            </button>
          ))}
        </div>
      )}

      {q.kind === 'order' && (
        <>
          <div className={'drill-line' + (done ? (ok ? ' right' : ' wrong') : '')}>
            {value.length === 0 && <span className="muted small">Bấm các cụm bên dưới…</span>}
            {value.map((i) => (
              <button key={i} type="button" className="drill-piece" disabled={done} onClick={() => setValue(value.filter((x) => x !== i))}>{q.pieces[i]}</button>
            ))}
          </div>
          <div className="row">
            {q.pieces.map((p, i) => !value.includes(i) && (
              <button key={i} type="button" className="drill-piece" disabled={done} onClick={() => setValue([...value, i])}>{p}</button>
            ))}
          </div>
        </>
      )}

      {q.kind === 'cloze' && (
        <form onSubmit={submit} className="drill-text">
          {q.tokens.map((t, i) =>
            !t.blank ? (
              <span key={i}>{t.text} </span>
            ) : done ? (
              <span key={i}>
                {t.pre}
                {bare(value[i] || '') === bare(t.blank) ? <b className="fix">{t.blank}</b> : <><span className="strike">{value[i] || '…'}</span> <b className="fix">{t.blank}</b></>}
                {t.post}{' '}
              </span>
            ) : (
              <span key={i}>
                {t.pre}
                <input
                  {...FIELD}
                  className="drill-blank"
                  aria-label={`Từ thiếu, ${t.blank.length} chữ cái`}
                  placeholder={t.blank[0] + '…'}
                  style={{ width: `${Math.max(4, t.blank.length + 3)}ch` }}
                  value={value[i] || ''}
                  onChange={(e) => setValue({ ...value, [i]: e.target.value })}
                />
                {t.post}{' '}
              </span>
            ),
          )}
          <button type="submit" hidden />
        </form>
      )}

      {q.kind === 'type' && (
        <form onSubmit={submit}>
          <input {...FIELD} autoFocus className={'input' + (done ? (ok ? ' right' : ' wrong') : '')} style={{ width: '100%' }} placeholder="Gõ câu trả lời…" value={value} disabled={done} onChange={(e) => setValue(e.target.value)} />
        </form>
      )}

      {q.kind === 'sentence' && !done && (
        <textarea
          {...FIELD}
          className="textarea"
          rows={4}
          placeholder="Gõ cả câu tiếng Anh… (không chấm hoa/thường và dấu câu)"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey) return;
            e.preventDefault();
            if (value.trim()) finish(value);
          }}
        />
      )}

      {!done && q.kind !== 'mcq' && q.kind !== 'spot' && (
        <div className="row">
          <button type="button" className="btn primary" disabled={!ready} onClick={() => finish(value)}>Kiểm tra</button>
          <button type="button" className="btn ghost" onClick={() => finish(q.kind === 'cloze' ? {} : q.kind === 'order' ? [] : '')}>Không nhớ, xem đáp án</button>
        </div>
      )}

      {done && (
        <div className={ok ? 'tip' : 'warn'} style={{ marginBottom: 0 }} role="status">
          <strong>{ok ? '✅ Đúng rồi!' : '❌ Chưa đúng.'}</strong>
          {diff && (
            <div className="drill-text" style={{ marginTop: 6 }}>
              {diff.parts.map((p, i) => (
                <span key={i}><span className={p.s === 'miss' ? 'drill-miss' : p.s === 'extra' ? 'strike' : ''}>{p.w}</span> </span>
              ))}
              <div className="muted small">
                Khớp {Math.round(diff.accuracy * 100)}% số từ{diff.accuracy < 1 && ' · từ tô vàng là từ bạn thiếu, từ gạch ngang là từ thừa hoặc sai'}.
              </div>
            </div>
          )}
          {!ok && q.kind === 'type' && <div>Đáp án: <b className="fix">{q.accept[0]}</b></div>}
          {!ok && q.kind === 'spot' && <div>Từ đúng: <b className="fix">{q.right}</b> (không phải “{bare(q.tokens[q.at])}”)</div>}
          {q.note && !diff && <div className="small" style={{ marginTop: 4 }}>{q.note}</div>}
        </div>
      )}
      {done && (
        <div>
          <button type="button" className="btn primary" autoFocus onClick={onNext}>{nextLabel}</button>
        </div>
      )}
    </div>
  );
}

// onFirstAnswer(q, ok) runs once per question, on the first try only.
export function DrillRound({ questions, onFirstAnswer, onRestart, onExit, exitLabel = '← Chọn lại' }) {
  const [queue, setQueue] = useState(questions);
  const [i, setI] = useState(0);
  const [results, setResults] = useState([]); // one per question: { q, ok }
  const q = queue[i];

  function result(ok) {
    if (!q.again) {
      setResults((r) => [...r, { q, ok }]);
      if (!q.retry) onFirstAnswer?.(q, ok);
    }
    // Missed: ask again a few questions later, up to two extra times.
    if (!ok && (q.again || 0) < 2) {
      const at = Math.min(queue.length, i + 4);
      setQueue([...queue.slice(0, at), { ...q, again: (q.again || 0) + 1 }, ...queue.slice(at)]);
    }
  }

  const right = results.filter((r) => r.ok).length;
  if (!q) {
    const wrong = results.filter((r) => !r.ok);
    return (
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Đúng ngay lần đầu: {right}/{results.length}</h3>
        {wrong.length ? (
          <>
            <div className="muted small">Những câu cần xem lại:</div>
            {wrong.map((r, k) => (
              <div key={k} className="vocab-item" style={{ padding: '6px 0' }}>
                <span className="badge">{r.q.label}</span> {r.q.note || r.q.prompt}
              </div>
            ))}
          </>
        ) : (
          <div>🎉 Bạn làm đúng hết!</div>
        )}
        <div className="row">
          {wrong.length > 0 && (
            <button
              className="btn primary"
              onClick={() => {
                setQueue(wrong.map((r) => ({ ...r.q, again: 0, retry: true })));
                setI(0);
                setResults([]);
              }}
            >
              Làm lại câu sai
            </button>
          )}
          {onRestart && <button className="btn" onClick={onRestart}>🔄 Lượt mới</button>}
          <button className="btn ghost" onClick={onExit}>{exitLabel}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="card stack">
      <div className="row small">
        <span className="muted">Câu {i + 1}/{queue.length}</span>
        <span className="spacer" />
        <span className="muted">Đúng {right}/{results.length}</span>
        <button className="btn ghost small" onClick={onExit}>✕ Thoát</button>
      </div>
      <div className="progress"><div style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      <DrillCard key={`${i}-${q.retry ? 'r' : ''}`} q={q} onResult={result} onNext={() => setI(i + 1)} nextLabel={i + 1 >= queue.length ? 'Xem kết quả' : 'Câu tiếp →'} />
    </div>
  );
}

// Chips for choosing exercise types; at least one stays on.
export function TagChips({ tags, on, onChange }) {
  return tags.map(([k, label]) => (
    <button
      key={k}
      type="button"
      aria-pressed={on.includes(k)}
      className={'chip' + (on.includes(k) ? ' on' : '')}
      onClick={() => {
        const next = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
        if (next.length) onChange(next);
      }}
    >
      {label}
    </button>
  ));
}
