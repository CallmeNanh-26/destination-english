// Generate the seven academic-writing listening tracks for the sprint page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACADEMIC_TERMS, ACADEMIC_TERM_BY_ID, SPRINT_DAYS } from '../src/data/academicWriting.js';
import { synth } from './tts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/audio/academic-writing');
const voice = 'en-GB-SoniaNeural';
fs.mkdirSync(outDir, { recursive: true });

async function render(name, lines, rate = '-5%') {
  // One synthesis request per track is substantially faster than requesting every sentence separately.
  const script = lines.join(' ... ');
  let audio;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      audio = await synth(script, voice, rate);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
    }
  }
  if (lastError) throw lastError;
  fs.writeFileSync(path.join(outDir, name), audio);
  console.log('Generated', name);
}

for (const day of SPRINT_DAYS) {
  const terms = day.termIds.map((id) => ACADEMIC_TERM_BY_ID[id]).filter(Boolean);
  const lines = [
    `Day ${day.day}. ${day.title}. ${day.focus}`,
    ...terms.flatMap((t) => [
      `The word is ${t.term}. ${t.definition}`,
      `In Vietnamese, it means ${t.vi}.`,
      `For example. ${t.example}`,
      `Useful collocations. ${t.collocations.join(', ')}.`,
    ]),
  ];
  await render(`day-${day.day}.mp3`, lines, '-5%');
}

const quizLines = ACADEMIC_TERMS.flatMap((t) => [
  `What is the academic term for this definition? ${t.short}`,
  `Pause and recall. The answer is ${t.term}.`,
]);
await render('review-quiz.mp3', quizLines, '-8%');
