// Form for adding a word to the notebook, used by the lesson side panel, the floating notebook and the word picker.
import { useRef, useState } from 'react';
import { lookupAndSave } from '../lib/dict';

export default function NoteForm({ unitId = '', initial = {}, autoFocus = false, onSaved }) {
  const [text, setText] = useState(initial.text || '');
  const [vi, setVi] = useState('');
  const [context, setContext] = useState(initial.context || '');
  const [msg, setMsg] = useState('');
  const wordRef = useRef(null);

  async function save(e) {
    e.preventDefault();
    const word = text.trim();
    if (!word) return;
    setText('');
    setVi('');
    setContext('');
    setMsg(`✓ Đã lưu “${word}”, đang tra phát âm và nghĩa…`);
    wordRef.current?.focus();
    // The word is stored at once; the lookup fills in the rest, so there is no need to wait for it.
    const { id, warning } = await lookupAndSave(word, context, unitId, vi, onSaved);
    setMsg(warning ? `✓ Đã lưu “${word}”. ${warning}` : `✓ Đã lưu “${word}” vào Sổ tay và lịch ôn`);
    return id;
  }

  return (
    <form onSubmit={save} className="stack" style={{ gap: 8 }}>
      <input ref={wordRef} className="input" aria-label="Từ hoặc cụm từ" placeholder="Từ / cụm từ / collocation…" value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="off" autoFocus={autoFocus} />
      <input className="input" aria-label="Nghĩa tiếng Việt" placeholder="Nghĩa tiếng Việt (để trống thì app tự tra)" value={vi} onChange={(e) => setVi(e.target.value)} />
      <input className="input" aria-label="Câu chứa từ đó" placeholder="Câu chứa từ đó (không bắt buộc)" value={context} onChange={(e) => setContext(e.target.value)} />
      <button className="btn primary" disabled={!text.trim()}>+ Lưu vào sổ tay</button>
      {msg && <div className="muted small" role="status">{msg}</div>}
    </form>
  );
}
