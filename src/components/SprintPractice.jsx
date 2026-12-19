// Practice tabs of the 7-Day Sprint: a step-by-step ladder to memorise each sentence, mixed drills, and translation.
import { useMemo, useState } from 'react';
import { ACADEMIC_TERMS } from '../data/academicWriting.js';
import { ACADEMIC_DRILLS } from '../data/academicDrills.js';
import { balanced, cloze, firstLetters, orderPieces, SPRINT_TAGS, sprintCandidates, tidy } from '../lib/drills';
import { speak } from '../lib/speech';
import { addCard, gradePractice } from '../lib/srs';
import { getState, update, useStore } from '../lib/store';
import { DrillCard, DrillRound, TagChips } from './Drill.jsx';
import ExerciseSection from './Exercise.jsx';

const MEMORY = 'aw7:memory'; // { levels: { 'cite:0': { level, times, at } } }
const STATS = 'aw7:drills'; // { terms: { cite: { ok, n } } }
const DAY = 86400000;
const RECHECK = [1, 2, 4, 7, 14]; // days until a memorised sentence should be recalled again

export function TermPicker({ dayTerms, picked, onChange }) {
  const same = (ids) => ids.length === picked.length && ids.every((id) => picked.includes(id));
  const all = ACADEMIC_TERMS.map((t) => t.id);
  const day = dayTerms.map((t) => t.id);
  const everything = picked.length === all.length;
  return (
    <div className="row small">
      <strong>Từ muốn luyện:</strong>
      {day.length < all.length && <button type="button" className={'chip' + (same(day) ? ' on' : '')} onClick={() => onChange(day)}>Từ của ngày này</button>}
      <button type="button" className={'chip' + (same(all) ? ' on' : '')} onClick={() => onChange(all)}>Cả 10 từ</button>
      {ACADEMIC_TERMS.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={!everything && picked.includes(t.id)}
          className={'chip' + (!everything && picked.includes(t.id) ? ' on' : '')}
          onClick={() => {
            // From “all ten”, the first tap narrows down to that one term.
            if (everything) return onChange([t.id]);
            const next = picked.includes(t.id) ? picked.filter((x) => x !== t.id) : [...picked, t.id];
            if (next.length) onChange(next);
          }}
        >
          {t.term}
        </button>
      ))}
    </div>
  );
}

// ---------- memorise one sentence, step by step ----------
const STEPS = ['Nghe và đọc', 'Điền vài từ', 'Xếp câu', 'Điền nhiều từ', 'Gợi ý chữ cái đầu', 'Tự viết lại'];
const TOP = STEPS.length;

function stepQuestion(line, step) {
  const base = { hint: line.vi, say: line.en, note: line.en, label: `Bước ${step + 1}/${TOP}: ${STEPS[step]}` };
  if (step === 1) return { ...base, kind: 'cloze', prompt: 'Điền các từ còn thiếu', tokens: cloze(line.en, 0.3) };
  if (step === 2) return { ...base, kind: 'order', prompt: 'Bấm các cụm theo đúng thứ tự', ...orderPieces(line.en) };
  if (step === 3) return { ...base, kind: 'cloze', prompt: 'Lần này thiếu nhiều từ hơn', tokens: cloze(line.en, 0.65) };
  if (step === 4) return { ...base, kind: 'sentence', prompt: firstLetters(line.en), target: line.en, pass: 0.85 };
  return { ...base, kind: 'sentence', prompt: 'Không nhìn gợi ý, viết lại cả câu', target: line.en, pass: 0.9 };
}

const isKnown = (m) => m?.level >= TOP;
const needsRecheck = (m) => isKnown(m) && Date.now() > m.at + RECHECK[Math.min(Math.max(m.times, 1), RECHECK.length) - 1] * DAY;

export function MemoryLadder({ terms }) {
  const levels = useStore((s) => s.progress[MEMORY])?.levels || {};
  const [active, setActive] = useState(null); // key of the open sentence
  const lines = useMemo(
    () => terms.flatMap((t) => t.definitionSentences.map((s, i) => ({ key: `${t.id}:${i}`, term: t, no: i + 1, of: t.definitionSentences.length, en: tidy(s.en), vi: s.vi }))),
    [terms],
  );
  const known = lines.filter((l) => isKnown(levels[l.key])).length;
  const at = lines.findIndex((l) => l.key === active);

  if (at >= 0) {
    return (
      <LadderRun
        key={active}
        line={lines[at]}
        saved={levels[active]}
        onExit={() => setActive(null)}
        onNextLine={at + 1 < lines.length ? () => setActive(lines[at + 1].key) : null}
      />
    );
  }
  const recheck = lines.find((l) => needsRecheck(levels[l.key]));
  const todo = lines.find((l) => !isKnown(levels[l.key]));
  return (
    <section className="aw-panel stack">
      <h2 style={{ margin: 0 }}>Học thuộc từng câu</h2>
      <p className="aw-muted" style={{ margin: 0 }}>
        Mỗi câu đi qua 6 bước, gợi ý giảm dần cho đến khi bạn tự viết lại được. Sai ở bước nào thì luyện lại bước đó. Bài chỉ chấm từ và thứ tự, không chấm
        hoa/thường hay dấu câu.
      </p>
      <strong className="small">Đã thuộc {known}/{lines.length} câu</strong>
      <div className="progress"><div style={{ width: `${(known / lines.length) * 100}%` }} /></div>
      <div className="row">
        {todo && <button type="button" className="btn primary" onClick={() => setActive(todo.key)}>{known || levels[todo.key] ? 'Học tiếp' : 'Bắt đầu'}</button>}
        {recheck && <button type="button" className="btn" onClick={() => setActive(recheck.key)}>⏰ Kiểm tra lại câu đã thuộc</button>}
      </div>
      <div>
        {lines.map((l) => {
          const m = levels[l.key];
          return (
            <button key={l.key} type="button" className="drill-row" onClick={() => setActive(l.key)}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b>{l.term.term}</b>
                {l.of > 1 && <span className="muted small"> · câu {l.no}</span>}
                <span className="muted small" style={{ display: 'block' }}>{l.vi}</span>
              </span>
              <span className={'badge' + (isKnown(m) && !needsRecheck(m) ? ' v' : '')}>
                {needsRecheck(m) ? '⏰ Kiểm tra lại' : isKnown(m) ? '✓ Đã thuộc' : m ? `Xong ${m.level}/${TOP} bước` : 'Chưa học'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function LadderRun({ line, saved, onExit, onNextLine }) {
  // A memorised sentence opens at the last step (a recall check); otherwise continue where the learner stopped.
  const [step, setStep] = useState(() => (isKnown(saved) ? TOP - 1 : saved?.level || 0));
  const [round, setRound] = useState(0);
  const [misses, setMisses] = useState(0);
  const [passed, setPassed] = useState(false);
  const [finished, setFinished] = useState(false);
  const q = useMemo(() => (step ? stepQuestion(line, step) : null), [line, step, round]);

  function save(level) {
    const levels = getState().progress[MEMORY]?.levels || {};
    const prev = levels[line.key];
    let next;
    if (level >= TOP) next = { level: TOP, times: isKnown(prev) && !needsRecheck(prev) ? prev.times : (prev?.times || 0) + 1, at: Date.now() };
    else if (level > (prev?.level || 0)) next = { level, times: prev?.times || 0, at: Date.now() };
    else return;
    update('progress', MEMORY, { levels: { ...levels, [line.key]: next }, at: Date.now() });
  }

  function result(ok) {
    setPassed(ok);
    if (ok) save(step + 1);
  }

  function next() {
    if (passed) {
      setMisses(0);
      if (step + 1 >= TOP) return setFinished(true);
      setStep(step + 1);
    } else if (misses >= 1 && step > 1) {
      // Two misses in a row: go one step back for more support.
      setMisses(0);
      setStep(step - 1);
    } else {
      setMisses(misses + 1);
      setRound(round + 1);
    }
    setPassed(false);
  }

  return (
    <section className="aw-panel stack">
      <div className="row small">
        <button type="button" className="btn small" onClick={onExit}>← Danh sách câu</button>
        <strong>{line.term.term}{line.of > 1 && ` · câu ${line.no}/${line.of}`}</strong>
      </div>
      <div className="progress"><div style={{ width: `${((finished ? TOP : step) / TOP) * 100}%` }} /></div>
      {finished ? (
        <>
          <h2 style={{ margin: 0 }}>🎉 Bạn đã thuộc câu này</h2>
          <div className="drill-text">{line.en}</div>
          <p className="aw-muted" style={{ margin: 0 }}>Vài ngày nữa câu này sẽ hiện “Kiểm tra lại” để bạn nhớ lâu.</p>
          <div className="row">
            {onNextLine && <button type="button" className="btn primary" autoFocus onClick={onNextLine}>Câu tiếp theo →</button>}
            <button type="button" className="btn" onClick={() => { setFinished(false); setStep(0); }}>Học lại từ đầu</button>
            <button type="button" className="btn ghost" onClick={onExit}>Danh sách câu</button>
          </div>
        </>
      ) : step === 0 ? (
        <>
          <div className="row small">
            <span className="badge v">Bước 1/{TOP}: {STEPS[0]}</span>
            <span className="spacer" />
            <button type="button" className="btn small" onClick={() => speak(line.en, 0.6)}>🐢 Chậm</button>
            <button type="button" className="btn small" onClick={() => speak(line.en, 0.9)}>🔊 Nghe</button>
          </div>
          <div className="drill-prompt">{line.en}</div>
          <div className="muted drill-hint">{line.vi}</div>
          <p className="aw-muted" style={{ margin: 0 }}>Nghe 2 lần, đọc to theo 2 lần, rồi sang bước tiếp.</p>
          <div><button type="button" className="btn primary" onClick={() => { save(1); setStep(1); }}>Sang bước 2 →</button></div>
        </>
      ) : (
        <DrillCard key={`${step}-${round}`} q={q} onResult={result} onNext={next} nextLabel={passed ? (step + 1 >= TOP ? 'Hoàn thành' : 'Bước tiếp →') : 'Thử lại'} />
      )}
    </section>
  );
}

// ---------- mixed drills ----------
export function SprintDrills({ terms }) {
  const stats = useStore((s) => s.progress[STATS])?.terms || {};
  const [tags, setTags] = useState(SPRINT_TAGS.map(([k]) => k));
  const [size, setSize] = useState(10);
  const [round, setRound] = useState(null);

  function start() {
    // Terms answered well so far start with a small handicap, so weak ones come up more often.
    const strong = (s) => s?.n >= 5 && s.ok / s.n >= 0.85;
    const head = Object.fromEntries(terms.map((t) => [t.id, strong(stats[t.id]) ? 1 : 0]));
    setRound({ id: Date.now(), qs: balanced(sprintCandidates(terms, ACADEMIC_TERMS, ACADEMIC_DRILLS, tags), size, head) });
  }

  function answered(q, ok) {
    const all = getState().progress[STATS]?.terms || {};
    const t = all[q.ref] || { ok: 0, n: 0 };
    // Halve old results now and then, so the rate follows recent work.
    const base = t.n >= 30 ? { ok: t.ok / 2, n: t.n / 2 } : t;
    update('progress', STATS, { terms: { ...all, [q.ref]: { ok: base.ok + (ok ? 1 : 0), n: base.n + 1 } }, at: Date.now() });
    addCard(`aw:${q.ref}`, 'academic', q.ref, 'academic-writing');
    gradePractice(`aw:${q.ref}`, ok);
  }

  if (round) return <DrillRound key={round.id} questions={round.qs} onFirstAnswer={answered} onRestart={start} onExit={() => setRound(null)} />;
  return (
    <section className="aw-panel stack">
      <h2 style={{ margin: 0 }}>Bài tập trộn</h2>
      <p className="aw-muted" style={{ margin: 0 }}>Câu sai sẽ quay lại ngay trong lượt này, và từ đó được đưa vào lịch Ôn tập. Từ nào yếu sẽ ra nhiều hơn.</p>
      <div className="row small"><strong>Dạng bài:</strong><TagChips tags={SPRINT_TAGS} on={tags} onChange={setTags} /></div>
      <div className="row small">
        <strong>Số câu:</strong>
        {[10, 20, 30].map((n) => <button key={n} type="button" className={'chip' + (size === n ? ' on' : '')} onClick={() => setSize(n)}>{n}</button>)}
      </div>
      <div><button type="button" className="btn primary" onClick={start}>Bắt đầu</button></div>
      <div>
        {terms.map((t) => {
          const s = stats[t.id];
          const rate = s?.n ? Math.round((s.ok / s.n) * 100) : 0;
          return (
            <div key={t.id} className="row small" style={{ padding: '5px 0', flexWrap: 'nowrap' }}>
              <span style={{ width: 130, flexShrink: 0 }}>{t.term}</span>
              <div className="progress" style={{ flex: 1 }}><div style={{ width: `${rate}%` }} /></div>
              <span className="muted" style={{ width: 76, textAlign: 'right' }}>{s?.n ? `đúng ${rate}%` : 'chưa làm'}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ---------- use the words: translation and explaining, graded by AI ----------
const APPLY = Object.fromEntries(
  ACADEMIC_TERMS.map((t) => [
    t.id,
    {
      title: t.term,
      items: [
        ...ACADEMIC_DRILLS[t.id].apply.map(([vi, ref]) => ({ t: 'tr', vi, ref, focus: t.term })),
        { t: 'tr', vi: `Giải thích bằng tiếng Anh: ${t.vi}`, ref: tidy(t.definition), focus: `nghĩa của ${t.term}` },
      ],
    },
  ]),
);

export function SprintApply({ terms }) {
  return (
    <div className="stack">
      {terms.map((t) => (
        <ExerciseSection key={t.id} section={APPLY[t.id]} unitId="aw7" sectionKey={`apply-${t.id}`} source={`7-Day Sprint – ${t.term}`} />
      ))}
    </div>
  );
}
