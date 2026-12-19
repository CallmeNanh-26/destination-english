// Floating notebook, available on every page except lessons (which have their own notes panel) and the notebook itself.
// Text selected on the page before opening it is filled in as the new word.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../lib/store';
import { speak } from '../lib/speech';
import NoteForm from './NoteForm.jsx';

function readSelection() {
  const sel = window.getSelection();
  const text = sel?.toString().trim().replace(/\s+/g, ' ') || '';
  if (!text || text.length > 60) return {};
  const around = sel.anchorNode?.parentElement?.textContent || '';
  const context = (around.match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim()).find((s) => s.includes(text) && s.length <= 250 && s !== text);
  return { text, context };
}

export default function QuickNote() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const picked = useRef({});
  const notebook = useStore((s) => s.notebook);
  const recent = Object.values(notebook).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

  function close() {
    picked.current = {};
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (pathname.startsWith('/unit/') || pathname === '/notebook') return null;
  if (!open) {
    return (
      <button className="quick-note-fab" onPointerDown={() => (picked.current = readSelection())} onClick={() => setOpen(true)} title="Thêm từ vào sổ tay (bôi đen từ trước để điền sẵn)">
        ✎ Thêm từ
      </button>
    );
  }
  return (
    <aside className="card quick-note stack" aria-label="Sổ tay từ vựng nhanh">
      <div className="row">
        <h3 style={{ margin: 0 }}>📒 Thêm từ mới</h3>
        <span className="spacer" />
        <Link to="/notebook" className="small">Sổ tay →</Link>
        <button className="icon-btn" onClick={close} title="Đóng (Esc)" aria-label="Đóng sổ tay">✕</button>
      </div>
      <NoteForm unitId={pathname === '/academic-writing' ? 'academic-writing' : ''} initial={picked.current} autoFocus />
      {recent.length > 0 && (
        <div>
          <div className="muted small">Mới thêm gần đây:</div>
          {recent.map((n) => (
            <div key={n.id} className="small" style={{ padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
              <strong>{n.text}</strong> <button className="icon-btn" aria-label={`Nghe ${n.text}`} onClick={() => speak(n.text)}>🔊</button>
              <span className="muted">{n.vi || <em>chưa có nghĩa</em>}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
