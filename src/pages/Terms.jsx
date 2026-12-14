import { Link } from 'react-router-dom';
import { termBooks } from '../data/index.js';
import { useStore } from '../lib/store';
import { bookProgress, unitProgress } from '../lib/progress';
import { MiniUnitBar } from '../components/Progress.jsx';

export default function Terms() {
  const state = useStore((s) => s);
  return (
    <div className="stack">
      <h1>Thuật ngữ chuyên ngành</h1>
      <p className="muted">
        Học thuật ngữ bằng flashcard (có lịch ôn theo đường cong lãng quên), trắc nghiệm nhiều chiều Anh – Việt – Trung,
        gõ thuật ngữ, bài tập nối, điền từ và dịch câu có AI chấm. ⭐ là thuật ngữ trọng tâm cho đề thi.
      </p>
      {termBooks.map((b) => {
        const bp = bookProgress(b, state);
        return (
          <div key={b.id} className="card" style={{ padding: 8 }}>
            <h3 style={{ padding: '8px 12px 0' }}>
              {b.title}{' '}
              <span className="muted small">
                · {bp.learned}/{bp.words} thuật ngữ đã học · {bp.pct}%
              </span>
            </h3>
            {b.units.map((u) => (
              <Link key={u.id} to={`/unit/${u.id}`} className="unit-row">
                <span className="unit-no">{u.no}</span>
                <span style={{ flex: 1 }}>
                  {u.title} <span className="muted small">({u.content.vocab.length} thuật ngữ)</span>
                </span>
                <MiniUnitBar p={unitProgress(u, state)} />
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}
