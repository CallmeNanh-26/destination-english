// Notebook entries and Sprint terms in the same shape as the unit vocabulary, so every exercise can use them.
import { tidy } from './drills.js';

export const noteAsWord = (n) => ({ w: n.text, ipa: n.ipa, pos: n.pos, vi: n.vi, en: n.en, ex: n.ex, col: n.col, syn: n.syn, ant: n.ant, fam: [] });

export const academicAsWord = (t) => ({ w: t.term, ipa: '', pos: 'term', vi: t.vi, en: tidy(t.definition), ex: [t.example], col: [], fam: [], syn: [], ant: [] });
