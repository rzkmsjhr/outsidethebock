import { emWidth } from './type-metrics';

/**
 * Breakout headlines: "We film your [fair]" renders "fair" in the ultra-wide cut.
 * The brackets are typed in the CMS. See DESIGN.md, "Headlines".
 */
export interface BreakoutPart {
  text: string;
  wide: boolean;
}

export function splitBreakout(text: string): BreakoutPart[] {
  return text
    // Punctuation right after the bracket belongs to the word: "[next]?"
    .split(/(\[[^\]]+\][^\s[]*)/)
    .filter(Boolean)
    .map((part) => (part.startsWith('[') ? { text: part.replace(/[[\]]/g, ''), wide: true } : { text: part, wide: false }));
}

/**
 * Widths in em, so the CSS can size a headline to its column before anything is drawn.
 * `line`: everything on one line, with the word already wide. `stack`: the longest part
 * when the word gets its own line (long headlines on phones).
 */
export function lockup(text: string) {
  const parts = splitBreakout(text);
  const widths = parts.map((part) => emWidth(part.wide ? part.text : part.text.trimEnd(), part.wide ? 'wide' : 'condensed'));
  const spaces = parts.length * 0.15;
  const round = (n: number) => Number((n * 1.01).toFixed(3));
  return { parts, line: round(widths.reduce((a, b) => a + b, 0) + spaces), stack: round(Math.max(...widths)) };
}

/** The headline without brackets, for metadata, labels and llms.txt. */
export const plainText = (text: string) => text.replace(/\[([^\]]+)\]/g, '$1');

/** CMS paragraphs: blocks separated by an empty line. */
export const paragraphs = (text = '') =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
