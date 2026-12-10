import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ACADEMIC_TERMS, ACADEMIC_TERM_BY_ID, SPRINT_DAYS } from '../data/academicWriting.js';
import { useStore, update } from '../lib/store.js';
import { addCard, dueCards, grade, GRADES, previewIntervals } from '../lib/srs.js';
import { speak } from '../lib/speech.js';

const START = new Date(2026, 11, 11);
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (index) => {
  const d = new Date(START);
  d.setDate(d.getDate() + index);
  return d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' });
};
const cardId = (id) => `aw:${id}`;
const progressKey = (day) => `aw7:day:${day}`;

function dayIndexNow() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((today - START) / 86400000);
  return Math.max(0, Math.min(6, diff));
}

function getProgress(progress, day) {
  return progress[progressKey(day)] || { checks: [], score: null, answers: {} };
}

export default function AcademicWritingSprint() {
  const allProgress = useStore((s) => s.progress);
  const cards = useStore((s) => s.cards);
  const [selectedDay, setSelectedDay] = useState(dayIndexNow() + 1);
  const [termIndex, setTermIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answers, setAnswers] = useState({});
  const [quizChecked, setQuizChecked] = useState(false);

  const day = SPRINT_DAYS[selectedDay - 1];
  const saved = getProgress(allProgress, selectedDay);
  const terms = useMemo(() => day.termIds.map((id) => ACADEMIC_TERM_BY_ID[id]).filter(Boolean), [day]);
  const activeTerm = terms[Math.min(termIndex, Math.max(0, terms.length - 1))];
  const dueAcademic = dueCards(cards).filter((c) => c.kind === 'academic').length;
  const totalChecks = SPRINT_DAYS.reduce((n, d) => n + d.tasks.length, 0);
  const completedChecks = SPRINT_DAYS.reduce((n, d) => n + getProgress(allProgress, d.day).checks.length, 0);
  const completedDays = SPRINT_DAYS.filter((d) => {
    const p = getProgress(allProgress, d.day);
    return p.checks.length === d.tasks.length && p.score !== null && p.score >= 80;
  }).length;

  useEffect(() => {
    terms.forEach((term) => addCard(cardId(term.id), 'academic', term.id, 'academic-writing'));
    setTermIndex(0);
    setFlipped(false);
    setAnswers({});
    setQuizChecked(false);
  }, [selectedDay]);

  useEffect(() => {
    setAnswers(saved.answers || {});
    setQuizChecked(saved.score !== null && saved.score !== undefined);
  }, [selectedDay, saved.score]);

  const selectedAnswerCount = Object.keys(answers).filter((k) => Number.isInteger(answers[k])).length;

  function setTaskDone(index, checked) {
    const checks = new Set(saved.checks || []);
    checked ? checks.add(index) : checks.delete(index);
    update('progress', progressKey(selectedDay), { ...saved, checks: [...checks], at: Date.now() });
  }

  function chooseAnswer(qIndex, optionIndex) {
    if (quizChecked) return;
    setAnswers((old) => ({ ...old, [qIndex]: optionIndex }));
  }

  function submitQuiz() {
    const correct = day.quiz.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
    const score = Math.round((correct / day.quiz.length) * 100);
    update('progress', progressKey(selectedDay), { ...saved, answers, score, at: Date.now() });
    setQuizChecked(true);
  }

  function retryQuiz() {
    setAnswers({});
    setQuizChecked(false);
    update('progress', progressKey(selectedDay), { ...saved, answers: {}, score: null, at: Date.now() });
  }

  function rate(rating) {
    if (!activeTerm) return;
    grade(cardId(activeTerm.id), rating);
    setFlipped(false);
    setTermIndex((i) => (i + 1) % terms.length);
  }

  function speakTerm(term) {
    speak(`${term.term}. ${term.definition}. For example: ${term.example}`, 0.88);
  }

  const dayPassed = saved.checks.length === day.tasks.length && saved.score !== null && saved.score >= 80;

  return (
    <div className="aw-page">
      <header className="aw-header">
        <div className="aw-kicker">DESTINATION ENGLISH · 7-DAY INTENSIVE</div>
        <h1>Academic Writing Vocabulary</h1>
        <p>Chương trình cấp tốc 7 ngày · 10 thuật ngữ học thuật · Nghe, nhớ, dùng và kiểm tra.</p>
        <div className="aw-stats">
          <div><strong>{completedDays}/7</strong><span>ngày đạt chuẩn</span></div>
          <div><strong>{completedChecks}/{totalChecks}</strong><span>nhiệm vụ đã xong</span></div>
          <div><strong>{dueAcademic}</strong><span>thẻ đến hạn ôn</span></div>
        </div>
        <div className="aw-progress"><span style={{ width: `${Math.round((completedChecks / totalChecks) * 100)}%` }} /></div>
      </header>

      <section className="aw-card aw-timeline">
        <div className="aw-section-heading">
          <div><span className="aw-label">RECALL SYSTEM</span><h2>Đường cong ôn tập</h2></div>
          <Link className="aw-text-link" to="/review">Mở hàng đợi FSRS →</Link>
        </div>
        <div className="aw-intervals">
          {[
            ['10 phút', 'Nhắc lại ngay sau buổi học'],
            ['1 ngày', 'Ôn vào ngày hôm sau'],
            ['3 ngày', 'Kiểm tra trí nhớ trung hạn'],
            ['7 ngày', 'Bài kiểm tra củng cố'],
          ].map(([time, label], i) => <div className="aw-interval" key={time}><b>{time}</b><span>{label}</span><i>{i + 1}</i></div>)}
        </div>
        <p className="aw-note">Đây là các mốc mục tiêu trong tuần cấp tốc. Mỗi flashcard được đưa vào thuật toán FSRS của ứng dụng; khoảng cách thực tế sẽ tự điều chỉnh theo mức bạn chọn: Quên, Khó, Nhớ hoặc Dễ.</p>
      </section>

      <div className="aw-layout">
        <aside className="aw-days">
          <div className="aw-card">
            <div className="aw-label">YOUR STUDY PLAN</div>
            <h2>7 ngày học</h2>
            {SPRINT_DAYS.map((d) => {
              const p = getProgress(allProgress, d.day);
              const done = p.checks.length === d.tasks.length && p.score !== null && p.score >= 80;
              return <button key={d.day} className={`aw-day-button ${selectedDay === d.day ? 'active' : ''}`} onClick={() => setSelectedDay(d.day)}>
                <span className="aw-day-number">{String(d.day).padStart(2, '0')}</span>
                <span className="aw-day-title"><b>Day {d.day}</b><small>{d.subtitle}</small><small className="muted">{dateLabel(d.day - 1)} · {d.minutes} phút</small></span>
                <span className={`aw-status ${done ? 'done' : ''}`}>{done ? '✓' : '○'}</span>
              </button>;
            })}
          </div>
        </aside>

        <main className="aw-main">
          <section className="aw-card aw-day-hero">
            <div className="aw-day-meta"><span>DAY {day.day} / 7</span><span>{dateLabel(day.day - 1)}</span><span>{day.minutes} MIN</span></div>
            <h2>{day.title}</h2>
            <h3>{day.subtitle}</h3>
            <p>{day.focus}</p>
            <div className="aw-label">SESSION TIMELINE</div>
            <div className="aw-session-grid">
              <div><b>10 phút</b><span>Ôn thẻ đến hạn</span></div>
              <div><b>15 phút</b><span>Học từ và nghe audio</span></div>
              <div><b>10 phút</b><span>Flashcard + phản xạ</span></div>
              <div><b>10–25 phút</b><span>Quiz và ứng dụng</span></div>
            </div>
          </section>

          <section className="aw-card">
            <div className="aw-section-heading"><div><span className="aw-label">LISTENING</span><h2>Nghe bài học</h2></div><span className="aw-pill">Mobile friendly</span></div>
            <p className="aw-note">Nghe track tiếng Anh, không cần mở transcript. Trên xe buýt, hãy nghe một lượt rồi tự nói từ khóa trước khi xem phần từ vựng.</p>
            <div className="aw-audio-player">
              <div className="aw-audio-icon">◖))</div>
              <div className="aw-audio-copy"><b>Audio lesson · Day {day.day}</b><span>Giọng đọc tiếng Anh từ thiết bị. Có thể nghe lặp lại khi di chuyển.</span></div>
              <span className="aw-audio-badge">LISTEN</span>
            </div>
            <div className="aw-audio-actions">
              <button className="aw-button primary" onClick={() => speak(day.termIds.map((id) => { const t = ACADEMIC_TERM_BY_ID[id]; return `The word is ${t.term}. ${t.definition}. In Vietnamese, it means ${t.vi}. For example: ${t.example}. Useful collocations: ${t.collocations.join(', ')}.`; }).join('. '), 0.86)}>▶ Phát bài nghe hôm nay</button>
              <button className="aw-button secondary" onClick={() => window.speechSynthesis?.cancel()}>■ Dừng audio</button>
            </div>
          </section>

          <section className="aw-card">
            <div className="aw-section-heading"><div><span className="aw-label">LEARN</span><h2>Từ vựng trọng tâm</h2></div><span className="aw-pill">{terms.length} thuật ngữ trong ngày</span></div>
            <div className="aw-term-list">
              {terms.map((term) => <article className="aw-term" key={term.id}>
                <div className="aw-term-top"><div><h3>{term.term}</h3><span>{term.ipa} · {term.pos}</span></div><button className="aw-icon-button" onClick={() => speakTerm(term)} aria-label={`Nghe ${term.term}`}>🔊</button></div>
                <p className="aw-vi">{term.vi}</p>
                <p>{term.definition}</p>
                <div className="aw-example"><b>Example</b><span>{term.example}</span><button onClick={() => speak(term.example, 0.9)}>🔊</button></div>
                <div className="aw-collocations">{term.collocations.map((c) => <span key={c}>{c}</span>)}</div>
              </article>)}
            </div>
          </section>

          <section className="aw-card">
            <div className="aw-section-heading"><div><span className="aw-label">ACTIVE RECALL</span><h2>Flashcard có chấm độ nhớ</h2></div><span className="aw-pill">{termIndex + 1}/{terms.length}</span></div>
            {activeTerm && <div className="aw-flash-wrap">
              <button className={`aw-flash ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped((v) => !v)}>
                {!flipped ? <>
                  <span className="aw-label">RECALL THE TERM</span>
                  <strong>{activeTerm.vi}</strong>
                  <span>Hãy nhớ thuật ngữ tiếng Anh và tự định nghĩa trước khi lật thẻ.</span>
                  <small>Chạm để xem đáp án</small>
                </> : <>
                  <span className="aw-label">ANSWER</span>
                  <strong>{activeTerm.term}</strong>
                  <span>{activeTerm.definition}</span>
                  <small>{activeTerm.example}</small>
                </>}
              </button>
              {flipped && <div className="aw-grades">
                {GRADES.map((g) => <button key={g.rating} className={`aw-grade ${g.cls}`} onClick={() => rate(g.rating)}>{g.label}<small>{previewIntervals(cardId(activeTerm.id))[g.rating]}</small></button>)}
              </div>}
              <div className="aw-card-nav"><button onClick={() => {setTermIndex((i) => (i + terms.length - 1) % terms.length);setFlipped(false);}}>← Trước</button><button onClick={() => {setTermIndex((i) => (i + 1) % terms.length);setFlipped(false);}}>Tiếp theo →</button></div>
            </div>}
            <p className="aw-note">Sau khi xem đáp án, chọn đúng mức độ nhớ. Các thẻ đã chấm sẽ đi vào hàng đợi ôn tập chung ở mục “Ôn tập”.</p>
          </section>

          <section className="aw-card">
            <div className="aw-section-heading"><div><span className="aw-label">DAILY CHECKLIST</span><h2>Nhiệm vụ bắt buộc</h2></div><span className="aw-pill">{saved.checks.length}/{day.tasks.length}</span></div>
            <div className="aw-checklist">
              {day.tasks.map((task, i) => <label key={i} className={saved.checks.includes(i) ? 'checked' : ''}><input type="checkbox" checked={saved.checks.includes(i)} onChange={(e) => setTaskDone(i, e.target.checked)} /><span>{task}</span></label>)}
            </div>
          </section>

          <section className="aw-card">
            <div className="aw-section-heading"><div><span className="aw-label">TEST YOURSELF</span><h2>Kiểm tra cuối buổi</h2></div><span className="aw-pill">{day.quiz.length} câu · yêu cầu 80%</span></div>
            {day.quiz.map((q, i) => <div className="aw-question" key={i}>
              <b>{i + 1}. {q.question}</b>
              <div className="aw-options">
                {q.options.map((option, j) => {
                  const picked = answers[i] === j;
                  const correct = quizChecked && q.answer === j;
                  const wrong = quizChecked && picked && q.answer !== j;
                  return <button key={j} className={`aw-option ${picked ? 'picked' : ''} ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''}`} onClick={() => chooseAnswer(i, j)} disabled={quizChecked}>{option}</button>;
                })}
              </div>
              {quizChecked && <p className="aw-explanation">{q.explain}</p>}
            </div>)}
            <div className="aw-quiz-footer">
              {quizChecked ? <><strong className={saved.score >= 80 ? 'pass' : 'fail'}>Kết quả: {saved.score}% {saved.score >= 80 ? '· Đạt' : '· Cần làm lại'}</strong><button className="aw-button" onClick={retryQuiz}>Làm lại quiz</button></> :
                <><span>{selectedAnswerCount}/{day.quiz.length} câu đã chọn</span><button className="aw-button primary" disabled={selectedAnswerCount !== day.quiz.length} onClick={submitQuiz}>Nộp bài</button></>}
            </div>
          </section>

          <section className={`aw-card aw-completion ${dayPassed ? 'passed' : ''}`}>
            <div><span className="aw-label">DAILY STANDARD</span><h2>{dayPassed ? 'Ngày học đã đạt chuẩn' : 'Chưa hoàn thành ngày học'}</h2><p>{dayPassed ? 'Bạn đã hoàn thành toàn bộ nhiệm vụ và đạt ít nhất 80% quiz.' : 'Đánh dấu checklist sau khi thực hiện thật và đạt tối thiểu 80% quiz để hoàn thành ngày.'}</p></div>
            <span className="aw-completion-mark">{dayPassed ? '✓' : `${saved.checks.length}/${day.tasks.length}`}</span>
          </section>

          <div className="aw-page-nav">
            <button className="aw-button secondary" disabled={selectedDay === 1} onClick={() => setSelectedDay((d) => d - 1)}>← Ngày trước</button>
            <button className="aw-button primary" disabled={selectedDay === 7} onClick={() => setSelectedDay((d) => d + 1)}>Ngày tiếp theo →</button>
          </div>
        </main>
      </div>
    </div>
  );
}
