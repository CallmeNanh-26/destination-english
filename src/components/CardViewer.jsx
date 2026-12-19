// Review cards with ← → navigation and the four FSRS grades.
import { useEffect, useState } from 'react';
import { grade, GRADES, previewIntervals } from '../lib/srs';
import { SpeakBtn, WordDetail } from './Vocab.jsx';

export default function CardViewer({ items, onGraded }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const idx = Math.min(i, items.length - 1);
  const cur = items[idx];

  const go = (step) => {
    setFlipped(false);
    setI((x) => (Math.min(x, items.length - 1) + step + items.length) % items.length);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!cur) return null;

  function rate(r) {
    grade(cur.id, r);
    setFlipped(false);
    onGraded?.(cur);
    // A graded due card leaves the queue, so the same index already shows the next card.
    if (!onGraded) go(1);
  }

  const { item } = cur;
  return (
    <>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => go(-1)} title="Thẻ trước (←)">←</button>
        <span className="muted">{idx + 1} / {items.length}</span>
        <button className="btn" onClick={() => go(1)} title="Thẻ sau (→)">→</button>
      </div>
      <div className="row small" style={{ maxWidth: 620, margin: '0 auto', width: '100%' }}>
        <span className="badge">{item.label}</span>
      </div>
      <div
        className="card"
        style={{ maxWidth: 620, margin: '0 auto', width: '100%', minHeight: 260, cursor: 'pointer' }}
        onClick={() => setFlipped((f) => !f)}
      >
        {item.word ? (
          <>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div className="flash-big">{item.word.w}</div>
              <div className="ipa">{item.word.ipa} {item.word.pos && `· ${item.word.pos}`}</div>
              <SpeakBtn text={item.word.w} />
            </div>
            {flipped ? (
              <div className="vocab-detail"><WordDetail v={item.word} /></div>
            ) : (
              <p className="muted small" style={{ textAlign: 'center' }}>Nhớ lại nghĩa, cách dùng… rồi chạm để xem · ← → để lướt</p>
            )}
          </>
        ) : (
          <>
            <div className="muted small">Câu này sai ở đâu? Hãy tự sửa trong đầu:</div>
            <h3 style={{ margin: '10px 0' }}>{item.error.wrong}</h3>
            {flipped ? (
              <div className="vocab-detail">
                <div className="fix">✓ {item.error.right}</div>
                {item.error.explain && <div className="small" style={{ marginTop: 6 }}>{item.error.explain}</div>}
                {item.error.source && <div className="muted small" style={{ marginTop: 6 }}>Nguồn: {item.error.source}</div>}
              </div>
            ) : (
              <p className="muted small">Chạm để xem cách sửa</p>
            )}
          </>
        )}
      </div>
      {flipped && (
        <div className="grades">
          {GRADES.map((g) => (
            <button key={g.rating} className={'grade ' + g.cls} onClick={() => rate(g.rating)}>
              {g.label}
              <small>{previewIntervals(cur.id)[g.rating]}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
