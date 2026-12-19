import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ACADEMIC_TERMS, ACADEMIC_TERM_BY_ID, SPRINT_DAYS, TRACK_2_PART_1, TRACK_2_PART_3 } from '../data/academicWriting.js';
import { useStore, update } from '../lib/store.js';
import { addCard, dueCards } from '../lib/srs.js';
import { speak } from '../lib/speech.js';
import { tidy } from '../lib/drills.js';
import { MemoryLadder, SprintApply, SprintDrills, TermPicker } from '../components/SprintPractice.jsx';

const TABS = [
  ['learn', '📖 Bài học'],
  ['memory', '🧠 Học thuộc'],
  ['drills', '🎯 Bài tập'],
  ['apply', '✍️ Dịch câu'],
];

const START = new Date(2026, 11, 11);
const keyForDay = (day) => `aw7:day:${day}`;
const cardId = (id) => `aw:${id}`;
const dayIndexNow = () => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.min(6, Math.floor((today - START) / 86400000)));
};
const dateLabel = (index) => {
  const d = new Date(START);
  d.setDate(d.getDate() + index);
  return d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' });
};
const emptyProgress = { checks: [], score: null, answers: {}, exact: {} };
// Full-width punctuation and words joined by the scan ("ofa") are not the learner's mistakes, so both sides are cleaned first.
const normalize = tidy;

function firstMismatch(expected, actual) {
  const a = normalize(expected).split(' ');
  const b = normalize(actual).split(' ');
  const limit = Math.max(a.length, b.length);
  for (let i = 0; i < limit; i++) {
    if (a[i] !== b[i]) {
      return { index: i + 1, expected: a[i] || '(không có)', actual: b[i] || '(bị thiếu)' };
    }
  }
  return null;
}

function speechSequence(items, onFinish) {
  let index = 0;
  let cancelled = false;
  let timer = null;
  const next = () => {
    if (cancelled) return;
    if (index >= items.length) {
      onFinish?.();
      return;
    }
    const item = items[index++];
    const utterance = new SpeechSynthesisUtterance(item.text);
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find((v) => v.lang === 'en-GB') || voices.find((v) => v.lang.startsWith('en')) || null;
    utterance.lang = utterance.voice?.lang || 'en-GB';
    utterance.rate = item.rate ?? 0.82;
    utterance.onend = () => { timer = window.setTimeout(next, item.pause ?? 700); };
    utterance.onerror = () => { timer = window.setTimeout(next, 700); };
    window.speechSynthesis.speak(utterance);
  };
  next();
  return () => {
    cancelled = true;
    if (timer) window.clearTimeout(timer);
    window.speechSynthesis.cancel();
  };
}

function PracticeLine({ id, label, target, translation, onChecked }) {
  const [visible, setVisible] = useState(true);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null);

  function check() {
    const correct = normalize(answer) === normalize(target);
    const mismatch = correct ? null : firstMismatch(target, answer);
    setResult({ correct, mismatch });
    if (correct) onChecked?.(true); // practising again never takes a pass away
  }

  return (
    <div className="aw-line-practice">
      <div className="aw-line-head">
        <b>{label}</b>
        <div className="aw-line-actions">
          <button type="button" className="aw-mini-button" onClick={() => speak(target, 0.8)}>🔊 Nghe chậm</button>
          <button type="button" className="aw-mini-button" onClick={() => speak(target, 0.96)}>▶ Nghe tốc độ thường</button>
          <button type="button" className="aw-mini-button" onClick={() => { setVisible((v) => !v); setResult(null); }}>
            {visible ? 'Ẩn câu' : 'Hiện câu'}
          </button>
        </div>
      </div>
      {visible && <p className="aw-source-line">{target}</p>}
      <p className="aw-line-translation">{translation}</p>
      <textarea
        className="aw-memory-input"
        value={answer}
        onChange={(e) => { setAnswer(e.target.value); setResult(null); }}
        placeholder="Che câu gốc, nghe lại rồi gõ nguyên văn câu tiếng Anh tại đây…"
        rows={3}
        spellCheck="false"
      />
      <div className="aw-line-footer">
        <button type="button" className="aw-button primary" disabled={!answer.trim()} onClick={check}>Đối chiếu nguyên văn</button>
        <span className="aw-hint">So khớp cả từ, thứ tự, hoa/thường và dấu câu.</span>
      </div>
      {result && (
        <div className={`aw-match ${result.correct ? 'correct' : 'incorrect'}`}>
          {result.correct
            ? '✓ Khớp nguyên văn hoàn toàn.'
            : `Chưa khớp. Vị trí lệch đầu tiên: từ thứ ${result.mismatch?.index}. Câu gốc: “${result.mismatch?.expected}”; câu bạn gõ: “${result.mismatch?.actual}”.`}
        </div>
      )}
    </div>
  );
}

function TermCard({ term, compact = false, onExactChecked }) {
  const [expanded, setExpanded] = useState(!compact);
  return (
    <article className="aw-term-card">
      <button type="button" className="aw-term-summary" onClick={() => setExpanded((v) => !v)}>
        <span className="aw-term-number">{String(ACADEMIC_TERMS.findIndex((t) => t.id === term.id) + 1).padStart(2, '0')}</span>
        <span className="aw-term-title">
          <b>{term.sourceHeading || term.term}</b>
          <small>{term.vi}</small>
        </span>
        <span className="aw-expand-indicator">{expanded ? '−' : '+'}</span>
      </button>
      {expanded && (
        <div className="aw-term-content">
          <div className="aw-original-label">ORIGINAL TEXT · KEEP VERBATIM</div>
          <h4>Definition – nguyên văn</h4>
          <p className="aw-original-intro">Đoạn gốc đầy đủ, giữ nguyên từ vựng và trật tự câu:</p>
          <p className="aw-verbatim-paragraph">{term.definition}</p>
          <p className="aw-original-intro">Bên dưới chỉ tách theo ranh giới câu để luyện nhớ; từng câu tiếng Anh vẫn giữ nguyên tuyệt đối.</p>
          {term.definitionSentences.map((line, i) => (
            <PracticeLine
              key={`${term.id}-def-${i}`}
              id={`${term.id}:definition:${i}`}
              label={`Definition · Sentence ${i + 1}`}
              target={line.en}
              translation={line.vi}
              onChecked={(ok) => onExactChecked?.(`${term.id}:definition:${i}`, ok)}
            />
          ))}
          <div className="aw-vietnamese-source">
            <b>Giải nghĩa tiếng Việt</b>
            <p>{term.vi}</p>
          </div>
          <h4>Câu ví dụ bổ trợ – không thuộc đoạn định nghĩa vừa xác nhận</h4>
          <PracticeLine
            id={`${term.id}:example`}
            label="Supplementary example"
            target={term.example}
            translation={term.exampleVi}
          />
          <div className="aw-recall-row">
            <button type="button" className="aw-button secondary" onClick={() => speak(`${term.term}. ${term.definition}. Example. ${term.example}`, 0.82)}>
              ▶ Nghe cả thuật ngữ + định nghĩa + ví dụ
            </button>
            <button type="button" className="aw-button secondary" onClick={() => speak(term.term, 0.78)}>
              🔊 Nghe riêng thuật ngữ
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function DefinitionQuiz({ questions, progress, saveProgress, title = 'Definition → Word' }) {
  const [answers, setAnswers] = useState(progress.answers || {});
  const [submitted, setSubmitted] = useState(progress.score !== null && progress.score !== undefined);

  useEffect(() => {
    setAnswers(progress.answers || {});
    setSubmitted(progress.score !== null && progress.score !== undefined);
  }, [questions, progress.score]);

  const options = useMemo(() => questions.map((q, i) => {
    const all = ACADEMIC_TERMS.map((t) => t.term);
    const correctIndex = all.indexOf(q.answer);
    const distractors = [all[(correctIndex + 1) % all.length], all[(correctIndex + 3) % all.length]];
    return [...distractors, q.answer].sort((a, b) => all.indexOf(a) - all.indexOf(b));
  }), [questions]);

  function submit() {
    const correct = questions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
    const score = Math.round((correct / Math.max(1, questions.length)) * 100);
    saveProgress({ answers, score });
    setSubmitted(true);
  }

  return (
    <section className="aw-panel">
      <div className="aw-panel-heading">
        <div><span className="aw-overline">ACTIVE RECALL</span><h2>{title}</h2></div>
        <span className="aw-pill">{questions.length} câu · yêu cầu 80%</span>
      </div>
      <p className="aw-muted"><b>Part 1: Definition to word. Say the term before the audio gives the answer.</b></p>
      <p className="aw-muted">Đọc định nghĩa đúng nguyên văn từ Track 2 Part 1. Chọn thuật ngữ trước khi xem đáp án.</p>
      {questions.map((q, i) => (
        <div className="aw-quiz-question" key={`${q.answer}-${i}`}>
          <b>{i + 1}. {q.prompt}</b>
          <div className="aw-quiz-options">
            {options[i].map((option) => {
              const chosen = answers[i] === option;
              const right = submitted && option === q.answer;
              const wrong = submitted && chosen && option !== q.answer;
              return (
                <button
                  type="button"
                  key={option}
                  className={`aw-option ${chosen ? 'picked' : ''} ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}`}
                  disabled={submitted}
                  onClick={() => setAnswers((old) => ({ ...old, [i]: option }))}
                >{option}</button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="aw-quiz-footer">
        {submitted
          ? <><b className={progress.score >= 80 ? 'aw-pass' : 'aw-fail'}>Điểm: {progress.score}% {progress.score >= 80 ? '· Đạt' : '· Chưa đạt'}</b><button type="button" className="aw-button" onClick={() => { setAnswers({}); setSubmitted(false); saveProgress({ answers: {}, score: null }); }}>Làm lại</button></>
          : <><span>{Object.keys(answers).filter((k) => answers[k]).length}/{questions.length} câu đã chọn</span><button type="button" className="aw-button primary" disabled={Object.keys(answers).filter((k) => answers[k]).length !== questions.length} onClick={submit}>Nộp bài</button></>}
      </div>
      {submitted && <p className="aw-muted">Đáp án đúng được đánh dấu màu xanh. Hãy quay lại phần nguyên văn để học lại những câu có thuật ngữ chọn sai.</p>}
    </section>
  );
}

function DailyListening({ day, terms }) {
  const [quizPlaying, setQuizPlaying] = useState(false);
  const [stopSequence, setStopSequence] = useState(null);

  function listenDay() {
    const lines = terms.flatMap((t) => [
      { text: `The term is ${t.term}.`, rate: 0.78, pause: 450 },
      ...t.definitionSentences.map((s) => ({ text: s.en, rate: 0.8, pause: 500 })),
      { text: `Supplementary example.`, rate: 0.8, pause: 250 },
      { text: t.example, rate: 0.82, pause: 900 },
    ]);
    speak(lines.map((x) => x.text).join(' ... '), 0.82);
  }

  function listenRecallQuiz() {
    window.speechSynthesis.cancel();
    setQuizPlaying(true);
    const items = terms.map((t, i) => ([
      { text: `Question ${i + 1}. ${t.definition}`, rate: 0.8, pause: 5200 },
      { text: `The answer is ${t.term}.`, rate: 0.82, pause: 1400 },
    ])).flat();
    const stop = speechSequence(items, () => { setQuizPlaying(false); setStopSequence(null); });
    setStopSequence(() => stop);
  }

  function stop() {
    stopSequence?.();
    window.speechSynthesis.cancel();
    setQuizPlaying(false);
    setStopSequence(null);
  }

  return (
    <section className="aw-panel aw-listening-panel">
      <div className="aw-panel-heading">
        <div><span className="aw-overline">LISTENING IMMERSION</span><h2>Nghe thấm dần – bài hôm nay</h2></div>
        <span className="aw-pill">English audio</span>
      </div>
      <p className="aw-muted"><b>TRACK 1 — GUIDED LISTENING</b><br/>Listen to the word, repeat it aloud, then listen to the meaning and example.</p>
      <p className="aw-muted">Nghe mà chưa nhìn văn bản ở lượt đầu. Lượt hai vừa nghe vừa nhìn. Lượt ba dừng sau mỗi câu và nhắc lại thành tiếng.</p>
      <div className="aw-listen-actions">
        <button type="button" className="aw-button primary" onClick={listenDay}>▶ Nghe nguyên văn bài hôm nay</button>
        <button type="button" className="aw-button" disabled={quizPlaying} onClick={listenRecallQuiz}>🎧 Nghe quiz – có 4 giây tự nhớ đáp án</button>
        <button type="button" className="aw-button secondary" onClick={stop}>■ Dừng nghe</button>
      </div>
      <div className="aw-listening-steps">
        <div><b>1. First listen</b><span>Nghe toàn bộ định nghĩa và ví dụ, không nhìn chữ.</span></div>
        <div><b>2. Listen + read</b><span>Nghe lại từng câu, mắt theo đúng nguyên văn.</span></div>
        <div><b>3. Shadowing</b><span>Nghe một câu, dừng lại, nhắc lại cả câu.</span></div>
        <div><b>4. Recall</b><span>Nghe định nghĩa, tự gọi tên thuật ngữ trước khi giọng đọc đưa đáp án.</span></div>
      </div>
    </section>
  );
}

export default function AcademicWritingSprint() {
  const allProgress = useStore((s) => s.progress);
  const cards = useStore((s) => s.cards);
  const [selectedDay, setSelectedDay] = useState(dayIndexNow() + 1);

  const [tab, setTab] = useState('learn');
  const tabsRef = useRef(null);

  const day = SPRINT_DAYS[selectedDay - 1];
  const saved = allProgress[keyForDay(selectedDay)] || emptyProgress;
  const terms = useMemo(() => day.termIds.map((id) => ACADEMIC_TERM_BY_ID[id]).filter(Boolean), [day]);
  const [picked, setPicked] = useState(day.termIds);
  useEffect(() => setPicked(day.termIds), [day]);
  const practice = useMemo(() => ACADEMIC_TERMS.filter((t) => picked.includes(t.id)), [picked]);
  const dueAcademic = dueCards(cards).filter((c) => c.kind === 'academic').length;
  const exactCount = Object.entries(saved.exact || {}).filter(([key, value]) => key.includes(':definition:') && value).length;
  const totalChecks = SPRINT_DAYS.reduce((n, d) => n + d.tasks.length, 0);
  const completedChecks = SPRINT_DAYS.reduce((n, d) => n + (allProgress[keyForDay(d.day)]?.checks?.length || 0), 0);
  const completedDays = SPRINT_DAYS.filter((d) => {
    const p = allProgress[keyForDay(d.day)] || emptyProgress;
    return p.checks.length === d.tasks.length && p.score !== null && p.score >= 80;
  }).length;

  useEffect(() => {
    day.termIds.forEach((id) => addCard(cardId(id), 'academic', id, 'academic-writing'));
  }, [selectedDay]);

  function saveDay(next) {
    update('progress', keyForDay(selectedDay), { ...saved, ...next, at: Date.now() });
  }

  function setTaskDone(index, checked) {
    const checks = new Set(saved.checks || []);
    checked ? checks.add(index) : checks.delete(index);
    saveDay({ checks: [...checks] });
  }

  function onExactChecked(id, checked) {
    saveDay({ exact: { ...(saved.exact || {}), [id]: checked } });
  }

  const questions = useMemo(
    () => terms.map((t) => ({ prompt: TRACK_2_PART_1[ACADEMIC_TERMS.findIndex((source) => source.id === t.id)], answer: t.term })),
    [terms],
  );

  const dayExactLines = terms.reduce((n, t) => n + t.definitionSentences.length, 0);
  const exactRequired = selectedDay <= 5 || selectedDay === 7;
  const exactPassed = !exactRequired || exactCount === dayExactLines;
  const dayPassed = saved.checks.length === day.tasks.length && saved.score !== null && saved.score >= 80 && exactPassed;

  return (
    <div className="aw-page">
      <header className="aw-header">
        <div className="aw-kicker">DESTINATION ENGLISH · VERBATIM MEMORY PROGRAM</div>
        <h1>Academic Writing Vocabulary</h1>
        <p>Học thuộc từng câu, từng chữ của tài liệu gốc. Hiểu nghĩa tiếng Việt. Nghe lặp lại cho đến khi có thể tự nhớ và tái hiện.</p>
        <div className="aw-stats">
          <div><strong>10</strong><span>thuật ngữ gốc</span></div>
          <div><strong>{completedDays}/7</strong><span>ngày đạt chuẩn</span></div>
          <div><strong>{dueAcademic}</strong><span>thẻ FSRS đến hạn</span></div>
        </div>
        <div className="aw-progress"><span style={{ width: `${Math.round((completedChecks / totalChecks) * 100)}%` }} /></div>
        <div className="aw-jump">
          {TABS.slice(1).map(([k, label]) => (
            <button key={k} type="button" className="aw-button" onClick={() => { setTab(k); tabsRef.current?.scrollIntoView({ block: 'start' }); }}>{label}</button>
          ))}
        </div>
      </header>

      <details className="aw-guide">
      <summary>Nguyên tắc và khung giờ học</summary>

      <section className="aw-panel aw-method">
        <div className="aw-panel-heading"><div><span className="aw-overline">HOW TO LEARN</span><h2>Nguyên tắc học trong tuần này</h2></div><Link className="aw-text-link" to="/review">Hàng đợi FSRS →</Link></div>
        <div className="aw-rule-grid">
          <div><b>Giữ nguyên</b><span>Không sửa định nghĩa, từ ngữ hay trật tự câu trong văn bản gốc.</span></div>
          <div><b>Hiểu trước khi thuộc</b><span>Mỗi câu có nghĩa tiếng Việt sát nội dung, không chỉ dịch mỗi thuật ngữ.</span></div>
          <div><b>Nghe – nhắc lại – gõ</b><span>Nghe chậm, shadowing, che câu gốc rồi gõ lại từng câu.</span></div>
          <div><b>Kiểm tra nghiêm</b><span>Đối chiếu chính xác từ, thứ tự, hoa/thường và dấu câu.</span></div>
        </div>
        <p className="aw-muted">Phần định nghĩa tiếng Anh hiển thị trong từng thẻ được cập nhật theo đúng văn bản bạn vừa cung cấp. Các câu ví dụ ở cuối mỗi thẻ chỉ là nội dung bổ trợ, không thuộc phần định nghĩa cần học thuộc.</p>
      </section>

      <section className="aw-panel aw-timeline">
        <div className="aw-panel-heading"><div><span className="aw-overline">DAILY TIMELINE</span><h2>Khung học nghiêm ngặt</h2></div><span className="aw-pill">{day.minutes} phút hôm nay</span></div>
        <div className="aw-time-grid">
          <div><b>00–05 phút</b><span>Nghe toàn bài hôm nay</span></div>
          <div><b>05–15 phút</b><span>Đọc từng câu + hiểu nghĩa tiếng Việt</span></div>
          <div><b>15–25 phút</b><span>Nghe chậm và shadowing</span></div>
          <div><b>25–40 phút</b><span>Che câu gốc, gõ lại nguyên văn</span></div>
          <div><b>40–50 phút</b><span>Quiz Definition → Word</span></div>
          <div><b>Cuối ngày</b><span>Ôn lại thẻ đến hạn trong FSRS</span></div>
        </div>
        <div className="aw-spaced">
          <b>Mốc ôn lặp lại</b>
          <span>Ngay sau học · Ngày hôm sau · Sau 3 ngày · Ngày 7</span>
          <small>FSRS điều chỉnh lịch từng thẻ theo kết quả nhớ Quên / Khó / Nhớ / Dễ.</small>
        </div>
      </section>

      </details>

      <div className="aw-layout">
        <aside className="aw-days">
          <div className="aw-panel">
            <div className="aw-overline">YOUR 7-DAY PLAN</div>
            <h2>Chọn ngày học</h2>
            {SPRINT_DAYS.map((d) => {
              const p = allProgress[keyForDay(d.day)] || emptyProgress;
              const done = p.checks.length === d.tasks.length && p.score !== null && p.score >= 80;
              return (
                <button key={d.day} type="button" className={`aw-day-button ${selectedDay === d.day ? 'active' : ''}`} onClick={() => setSelectedDay(d.day)}>
                  <span className="aw-day-number">{String(d.day).padStart(2, '0')}</span>
                  <span className="aw-day-title"><b>Day {d.day}</b><small>{d.title}</small><small className="aw-day-date">{dateLabel(d.day - 1)} · {d.minutes} phút</small></span>
                  <span className={`aw-status ${done ? 'done' : ''}`}>{done ? '✓' : '○'}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="aw-main">
          <section className="aw-panel aw-day-hero">
            <div className="aw-day-meta"><span>DAY {day.day} / 7</span><span>{dateLabel(day.day - 1)}</span><span>{day.minutes} MIN</span></div>
            <h2>{day.title}</h2>
            <h3>{day.subtitle}</h3>
            <p>Hôm nay cần học thuộc nguyên văn các câu tiếng Anh, đồng thời hiểu được nội dung từng câu.</p>
            <div className="aw-day-expect">Mục tiêu hôm nay: {terms.map((t) => t.term).join(' · ')}</div>
          </section>

          <div className="tabs" style={{ margin: 0 }} ref={tabsRef}>
            {TABS.map(([k, label]) => (
              <button key={k} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
          {tab !== 'learn' && <section className="aw-panel"><TermPicker dayTerms={terms} picked={picked} onChange={setPicked} /></section>}
          {tab === 'memory' && <MemoryLadder key={picked.join()} terms={practice} />}
          {tab === 'drills' && <SprintDrills key={picked.join()} terms={practice} />}
          {tab === 'apply' && <SprintApply terms={practice} />}

          {tab === 'learn' && <>
          <DailyListening day={day} terms={terms} />

          <section className="aw-panel">
            <div className="aw-panel-heading"><div><span className="aw-overline">ORIGINAL PASSAGE</span><h2>Định nghĩa và ví dụ nguyên văn</h2></div><span className="aw-pill">{terms.length} thuật ngữ</span></div>
            <p className="aw-muted">Mỗi định nghĩa được tách thành các câu gốc để dễ luyện. Việc tách câu chỉ phục vụ học tập; từ ngữ tiếng Anh không bị thay đổi.</p>
            <div className="aw-term-list">
              {terms.map((term) => (
                <TermCard
                  key={term.id}
                  term={term}
                  compact={selectedDay >= 6}
                  onExactChecked={onExactChecked}
                />
              ))}
            </div>
            {selectedDay !== 6 && <p className="aw-muted">Đã kiểm tra nguyên văn: {exactCount}/{dayExactLines} câu ở ngày này. {exactRequired ? 'Tất cả câu trong phần định nghĩa phải khớp hoàn toàn để đạt chuẩn.' : 'Đây là phần ôn lại; tiếp tục luyện các câu chưa chắc.'}</p>}
          </section>

          <DefinitionQuiz
            questions={questions}
            progress={saved}
            title={selectedDay >= 6 ? 'Track 2 · Definition → Word' : 'Kiểm tra nhanh · Definition → Word'}
            saveProgress={saveDay}
          />

          {selectedDay >= 6 && (
            <>
              <section className="aw-panel">
                <div className="aw-panel-heading"><div><span className="aw-overline">TRACK 2 · PART 2</span><h2>Word → Meaning</h2></div></div>
                <p className="aw-verbatim-paragraph">Part 2: Word to meaning. Explain each term in one short English sentence.</p>
                <p className="aw-muted">Dùng phần định nghĩa nguyên văn ở trên để học thuộc; sau đó thử tự giải thích bằng một câu tiếng Anh ngắn, không nhìn tài liệu.</p>
              </section>
              <section className="aw-panel">
                <div className="aw-panel-heading"><div><span className="aw-overline">TRACK 2 · PART 3</span><h2>Ba cặp khái niệm cần phân biệt</h2></div></div>
                {TRACK_2_PART_3.map((item) => (
                  <article className="aw-contrast" key={item.title}>
                    <h3>{item.title}</h3>
                    <p className="aw-original-line">{item.en}</p>
                    <p className="aw-line-translation">{item.vi}</p>
                    <button type="button" className="aw-mini-button" onClick={() => speak(item.en, 0.82)}>🔊 Nghe nguyên văn</button>
                  </article>
                ))}
              </section>
            </>
          )}

          <section className="aw-panel">
            <div className="aw-panel-heading"><div><span className="aw-overline">DAILY CHECKLIST</span><h2>Nhiệm vụ bắt buộc</h2></div><span className="aw-pill">{saved.checks.length}/{day.tasks.length}</span></div>
            <div className="aw-checklist">
              {day.tasks.map((task, i) => (
                <label key={i} className={saved.checks.includes(i) ? 'checked' : ''}>
                  <input type="checkbox" checked={saved.checks.includes(i)} onChange={(e) => setTaskDone(i, e.target.checked)} />
                  <span>{task}</span>
                </label>
              ))}
            </div>
          </section>

          <section className={`aw-panel aw-completion ${dayPassed ? 'passed' : ''}`}>
            <div><span className="aw-overline">DAILY STANDARD</span><h2>{dayPassed ? 'Ngày học đã đạt chuẩn' : 'Chưa hoàn thành ngày học'}</h2><p>{dayPassed ? 'Đã hoàn thành checklist, đạt ít nhất 80% quiz và đạt yêu cầu nhớ nguyên văn.' : `Cần hoàn thành checklist, đạt ít nhất 80% quiz${exactRequired ? ` và gõ khớp nguyên văn đủ ${dayExactLines} câu (hiện ${exactCount}/${dayExactLines}).` : '.'}`}</p></div>
            <span className="aw-completion-mark">{dayPassed ? '✓' : `${saved.checks.length}/${day.tasks.length}`}</span>
          </section>

          </>}

          <div className="aw-page-nav">
            <button type="button" className="aw-button secondary" disabled={selectedDay === 1} onClick={() => setSelectedDay((d) => d - 1)}>← Ngày trước</button>
            <button type="button" className="aw-button primary" disabled={selectedDay === 7} onClick={() => setSelectedDay((d) => d + 1)}>Ngày tiếp theo →</button>
          </div>
        </main>
      </div>
    </div>
  );
}
