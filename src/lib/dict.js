// Look up a word/phrase (free dictionary API for IPA + audio, Gemini for Vietnamese meaning)
// and save it into the notebook.
import { hasKey, lookupPhrase } from './ai';
import { addNote } from './collect';
import { getState } from './store';

async function freeDictionary(text) {
  const base = import.meta.env.DEV ? '/dict-api' : 'https://api.dictionaryapi.dev';
  const res = await fetch(`${base}/api/v2/entries/en/${encodeURIComponent(text.toLowerCase())}`);
  if (!res.ok) return null;
  const [entry] = await res.json();
  const phon = entry.phonetics?.find((p) => p.audio && p.text) || entry.phonetics?.find((p) => p.text) || {};
  const meaning = entry.meanings?.[0];
  return {
    ipa: entry.phonetic || phon.text || '',
    audio: entry.phonetics?.find((p) => p.audio)?.audio || '',
    pos: meaning?.partOfSpeech || '',
    en: meaning?.definitions?.[0]?.definition || '',
    ex: meaning?.definitions?.find((d) => d.example)?.example,
  };
}

// The word is saved right away (so it is never lost) and completed when the lookup returns.
// `vi` is the learner's own meaning and wins over the looked-up one; onSaved(id) runs after the first save.
export async function lookupAndSave(text, context, unit, vi = '', onSaved) {
  text = text.trim();
  const own = { text, unit, context, vi: vi.trim() };
  const known = Object.values(getState().notebook).find((n) => n.text === text);
  const id = addNote(filled({ ...own, ex: known?.ex?.length ? known.ex : [context].filter(Boolean) }));
  onSaved?.(id);
  const [dict, ai] = await Promise.all([
    freeDictionary(text).catch(() => null),
    hasKey() ? lookupPhrase(text, context).catch((e) => ({ error: e.message })) : null,
  ]);
  const entry = {
    ...own,
    pos: ai?.pos || dict?.pos,
    ipa: ai?.ipa || dict?.ipa,
    audio: dict?.audio,
    vi: own.vi || ai?.vi,
    en: ai?.en || dict?.en,
    ex: [context, ...(ai?.ex || (dict?.ex ? [dict.ex] : []))].filter(Boolean),
    col: ai?.col,
    syn: ai?.syn,
    ant: ai?.ant,
  };
  // Skip when the learner deleted the word during the lookup.
  if (getState().notebook[id]) addNote(filled(entry));
  const warning = ai?.error
    ? ai.error
    : !hasKey() && !own.vi
      ? 'Chưa có Gemini key nên chưa tra được nghĩa tiếng Việt, bạn có thể tự điền trong Sổ tay.'
      : '';
  return { id, entry, warning };
}

// Only what was found, so a failed lookup never wipes details saved earlier.
const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
