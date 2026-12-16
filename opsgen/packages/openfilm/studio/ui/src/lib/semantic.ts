/** Semantic editing's pure parts (components/SemanticEditor). */
import type { TranscriptWord } from './transcript-cut.ts';

/** The silences between words longer than `minS`, as film ranges to cut, `padS` kept on each side. */
export function pausesOf(words: readonly TranscriptWord[], minS: number, padS = 0.08): { startMs: number; endMs: number }[] {
  const out: { startMs: number; endMs: number }[] = [];
  for (let i = 1; i < words.length; i++) {
    const a = words[i - 1]!.end + padS, b = words[i]!.start - padS;
    if (b - a >= minS) out.push({ startMs: Math.round(a * 1000), endMs: Math.round(b * 1000) });
  }
  return out;
}

