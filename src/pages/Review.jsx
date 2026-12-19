// Review: (1) cards due by the forgetting curve, (2) a hand-picked word set practised with
// flashcards, mixed drills or AI-generated exercises (components/PickPractice.jsx).
import { useMemo, useState } from 'react';
import { allUnits, findUnit } from '../data/index.js';
import { balanced, wordCandidates, WORD_TAGS } from '../lib/drills';
import { useStore } from '../lib/store';
import { dueCards, gradePractice } from '../lib/srs';
import { downloadIcs, googleCalendarLink } from '../lib/calendar';
import { describeHabit, planSessions, sessionLabel } from '../lib/plan';
import { Link } from 'react-router-dom';
import CardViewer from '../components/CardViewer.jsx';
import { DrillRound } from '../components/Drill.jsx';
import PickPractice from '../components/PickPractice.jsx';
import { academicAsWord, noteAsWord } from '../lib/words';
import { ACADEMIC_TERM_BY_ID } from '../data/academicWriting.js';

function resolve(c, notebook, errors) {
  if (c.kind === 'academic') {
    const t = ACADEMIC_TERM_BY_ID[c.ref];
    return t && { label: 'Academic Writing · 7-Day Sprint', word: academicAsWord(t) };
  }
  if (c.kind === 'vocab') {
    const [unitId, w] = c.ref.split('|');
    const v = findUnit(unitId)?.content?.vocab.find((x) => x.w === w);
    return v && { label: 'Từ vựng · ' + findUnit(unitId).content.title, word: v };
  }
  if (c.kind === 'note') {
    const n = notebook[c.ref];
    return n && { label: 'Sổ tay', word: noteAsWord(n) };
  }
  const e = errors[c.ref];
  return e && { label: 'Lỗi sai · ' + (e.type || ''), error: e };
}

export default function Review() {
  const [mode, setMode] = useState('due');
  return (
    <div className="stack">
      <h1>Ôn tập</h1>
      <div className="tabs">
        <button className={'tab' + (mode === 'due' ? ' on' : '')} onClick={() => setMode('due')}>🔁 Ôn theo lịch</button>
        <button className={'tab' + (mode === 'pick' ? ' on' : '')} onClick={() => setMode('pick')}>🎯 Tự chọn từ để ôn</button>
      </div>
      {mode === 'due' ? <DueReview /> : <PickPractice />}
    </div>
  );
}

// ---------- 1. due by schedule ----------
function DueReview() {
  const state = useStore((s) => s);
  const { cards, notebook, errors } = state;
  const [reviewed, setReviewed] = useState(0);
  const [drill, setDrill] = useState(null); // questions for the due words, fixed when the round starts

  const queue = useMemo(
    () =>
      dueCards(cards)
        .sort((a, b) => new Date(a.card.due) - new Date(b.card.due))
        .map((c) => ({ id: c.id, item: resolve(c, notebook, errors) }))
        .filter((x) => x.item),
    [cards, notebook, errors],
  );
  const words = queue.filter((x) => x.item.word);

  // One question per due word (at most 20), with varied types; the answer grades the card.
  function startDrill() {
    const pool = allUnits.flatMap((u) => u.content?.vocab || []);
    const items = words.slice(0, 20).map((x) => ({ key: x.id, word: x.item.word }));
    setDrill({ id: Date.now(), qs: balanced(wordCandidates(items, pool, WORD_TAGS.map(([k]) => k)), items.length) });
  }

  const next = planSessions(cards, state.settings, state.activity, 30).sessions.find((s) => !s.now);

  return (
    <>
      <p className="muted">
        Thuật toán FSRS dựa trên đường cong lãng quên: thẻ bạn hay quên sẽ quay lại sớm, thẻ đã nhớ chắc sẽ giãn ra vài tuần, vài tháng.
        {reviewed > 0 && ` Hôm nay đã ôn ${reviewed} thẻ.`}
      </p>
      {!drill && words.length > 0 && (
        <div className="row">
          <button className="btn primary" onClick={startDrill}>🎯 Ôn {Math.min(words.length, 20)} từ bằng bài tập trộn</button>
          <span className="muted small">hoặc lật từng thẻ bên dưới</span>
        </div>
      )}
      {drill ? (
        <DrillRound
          key={drill.id}
          questions={drill.qs}
          exitLabel="← Về danh sách thẻ"
          onFirstAnswer={(q, ok) => {
            gradePractice(q.ref, ok);
            setReviewed((n) => n + 1);
          }}
          onRestart={words.length ? startDrill : null}
          onExit={() => setDrill(null)}
        />
      ) : queue.length ? (
        <CardViewer items={queue} onGraded={() => setReviewed((n) => n + 1)} />
      ) : (
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem' }}>🎉</div>
          <h2>Không còn thẻ nào cần ôn</h2>
          <p className="muted">
            {Object.keys(cards).length === 0
              ? 'Hãy học flashcard trong một Unit, lưu từ vào sổ tay hoặc làm bài nói/dịch để có thẻ ôn tập.'
              : next
                ? `Lần ôn tiếp theo: ${sessionLabel(next)} (${next.n} thẻ). Muốn ôn thêm? Dùng tab “Tự chọn từ để ôn”.`
                : 'Lịch ôn 30 ngày tới đang trống.'}
          </p>
        </div>
      )}

      <ReviewPlan state={state} />
    </>
  );
}

// ---------- suggested schedule ----------
const pct = (x) => `${Math.round(x * 100)}%`;

export function ReviewPlan({ state, compact = false }) {
  const { habit, sessions } = useMemo(
    () => planSessions(state.cards, state.settings, state.activity, 30),
    [state.cards, state.settings, state.activity],
  );
  const [showAll, setShowAll] = useState(false);
  const list = showAll ? sessions : sessions.slice(0, compact ? 3 : 5);

  return (
    <div className="card stack">
      <h3>📅 Lịch ôn đề xuất</h3>
      <p className="muted small" style={{ margin: 0 }}>
        Ngày ôn của từng thẻ được tính theo đường cong lãng quên (thẻ hay quên quay lại sớm, thẻ nhớ chắc giãn dần). {describeHabit(habit, state.settings)}
      </p>
      {sessions.length ? (
        <div>
          {list.map((s) => (
            <div key={s.start.getTime()} className="unit-row" style={{ alignItems: 'flex-start' }}>
              <div style={{ minWidth: 150 }}>
                <strong>{sessionLabel(s)}</strong>
                <div className="muted small">{s.n} thẻ · ~{s.minutes} phút</div>
              </div>
              <div className="small" style={{ flex: 1 }}>
                {s.recall !== null && (
                  <>
                    Độ nhớ dự kiến: <strong>{pct(s.recall)}</strong>
                    {s.recallIfSkipped < s.recall - 0.01 && (
                      <span className="muted"> · bỏ qua 3 ngày sẽ tụt còn {pct(s.recallIfSkipped)}</span>
                    )}
                  </>
                )}
                {s.newCards > 0 && <div className="muted">{s.newCards} thẻ mới, học lần đầu</div>}
              </div>
              {!compact && (
                <a className="btn small" target="_blank" rel="noreferrer" href={googleCalendarLink(s)} title="Thêm buổi này vào Google Calendar">
                  + Lịch
                </a>
              )}
            </div>
          ))}
          {sessions.length > list.length && (
            <button className="btn small" style={{ marginTop: 8 }} onClick={() => setShowAll(true)}>
              Xem cả {sessions.length} buổi trong 30 ngày tới
            </button>
          )}
        </div>
      ) : (
        <p className="muted small">Chưa có thẻ nào trong lịch ôn.</p>
      )}
      {!compact && (
        <>
          <div className="row">
            <button className="btn" disabled={!sessions.length} onClick={() => downloadIcs(state)}>⬇ Tải lịch 30 ngày (.ics)</button>
            <Link className="btn" to="/settings">⚙️ Đổi giờ nhắc</Link>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            Bấm “+ Lịch” để thêm từng buổi vào Google Calendar (có chuông nhắc), hoặc tải file .ics để nhập cả 30 ngày. Lịch thay đổi theo kết
            quả học, nên thỉnh thoảng hãy cập nhật lại.
          </p>
        </>
      )}
    </div>
  );
}
