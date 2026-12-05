/**
 * ittijah · اتجاه — bidi-safe text for Arabic UIs.
 * MIT © 2026 جمال أيمن (Gamal Ayman)
 */

export const C = Object.freeze({
  LRI: '\u2066', // left-to-right isolate
  RLI: '\u2067', // right-to-left isolate
  FSI: '\u2068', // first-strong isolate
  PDI: '\u2069', // pop directional isolate
  LRM: '\u200E', // left-to-right mark
  RLM: '\u200F', // right-to-left mark
});

const CONTROL = /[\u2066-\u2069\u200E\u200F\u202A-\u202E\u061C]/g;

/** Every bidi control character in the text, removed. For storing or indexing. */
export function strip(text) {
  return String(text).replace(CONTROL, '');
}

export function hasControls(text) {
  return /[\u2066-\u2069\u200E\u200F\u202A-\u202E\u061C]/.test(String(text));
}

const RTL_LETTER = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LTR_LETTER = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/;
const ARABIC_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/;
const MARK = /[\u0300-\u036F\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\uFE00-\uFE0F]/;
// Punctuation that belongs to the run it touches when it sits between or before
// letters and digits: the + of a phone number, the dots of a URL, the @ of an email.
const GLUE = new Set('+-.,:;/@_#%&\'$€£°*=\~^|?'.split(''));

function kind(ch) {
  if (MARK.test(ch)) return 'm';
  if (RTL_LETTER.test(ch)) return 'r';
  if (ARABIC_DIGIT.test(ch)) return 'r'; // AN behaves like the surrounding text; never isolate it
  if (LTR_LETTER.test(ch)) return 'l';
  if (ch >= '0' && ch <= '9') return 'l';
  if (GLUE.has(ch)) return 'g';
  return 'n';
}

/**
 * 'rtl', 'ltr' or null, from the first strong character. Digits alone are weak
 * and do not decide a direction.
 */
export function dirOf(text) {
  for (const ch of String(text)) {
    if (ARABIC_DIGIT.test(ch)) continue; // a digit is weak; it does not decide a direction
    const k = kind(ch);
    if (k === 'r') return 'rtl';
    if (k === 'l' && !(ch >= '0' && ch <= '9')) return 'ltr';
  }
  return null;
}

/** Wrap text in an isolate so its direction cannot leak into the line around it. */
export function isolate(text, dir = 'auto') {
  const s = String(text);
  if (!s) return s;
  if (s.startsWith(C.FSI) || s.startsWith(C.LRI) || s.startsWith(C.RLI)) return s;
  const open = dir === 'rtl' ? C.RLI : dir === 'ltr' ? C.LRI : C.FSI;
  return open + s + C.PDI;
}

/**
 * Isolate every left-to-right run inside right-to-left text.
 *
 * Pure Arabic, pure Latin, and text that is already isolated come back unchanged.
 * Brackets and spaces stay outside the isolate, so `(report.pdf)` keeps its
 * parentheses where the reader expects them.
 */
export function bidi(text) {
  const s = String(text);
  if (dirOf(s) !== 'rtl') return s;

  const chars = [...s];
  const out = [];
  let depth = 0; // inside an isolate we did not put there: copy through untouched
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];

    if (depth === 0 && /[\u2066-\u2069]/.test(ch)) {
      if (ch === C.PDI) depth = Math.max(0, depth - 1);
      else depth += 1;
      out.push(ch);
      i += 1;
      continue;
    }
    if (depth > 0) {
      if (ch === C.PDI) depth -= 1;
      out.push(ch);
      i += 1;
      continue;
    }

    const k = kind(ch);
    if (k !== 'l' && k !== 'g') {
      out.push(ch);
      i += 1;
      continue;
    }

    // Start of a possible LTR run. Collect letters, digits, glue between them, and
    // single spaces that have more LTR material on the other side.
    let j = i;
    let last = i; // last index that belongs to the run
    let hasLetterOrDigit = false;
    while (j < chars.length) {
      const cj = chars[j];
      const kj = kind(cj);
      if (kj === 'l') {
        hasLetterOrDigit = true;
        last = j;
        j += 1;
      } else if (kj === 'm') {
        j += 1; // a mark rides with the character before it
      } else if (kj === 'g') {
        j += 1; // glue only counts if LTR material follows; last is not advanced
      } else if (kj === 'n' && /\s/.test(cj)) {
        // a single space continues the run only when LTR material follows
        let t = j;
        while (t < chars.length && kind(chars[t]) === 'n' && /\s/.test(chars[t])) t += 1;
        if (t < chars.length && (kind(chars[t]) === 'l' || kind(chars[t]) === 'g')) {
          j = t;
        } else break;
      } else break;
    }

    if (!hasLetterOrDigit) {
      out.push(ch);
      i += 1;
      continue;
    }

    const run = chars.slice(i, last + 1).join('');
    out.push(C.FSI + run + C.PDI);
    i = last + 1;
  }

  return out.join('');
}

export default { bidi, isolate, dirOf, strip, hasControls, C };
