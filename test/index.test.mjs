import test from 'node:test';
import assert from 'node:assert/strict';
import { bidi, isolate, dirOf, strip, hasControls, C } from '../src/index.mjs';

const F = C.FSI;
const P = C.PDI;

// The words that must not be touched come first: a bidi pass that damages clean
// Arabic is worse than no bidi pass at all.

test('pure Arabic comes back byte for byte', () => {
  for (const s of ['السلام عليكم', 'الحمد لله رب العالمين', 'مدرسة', 'قال: «نعم» ثم مضى.']) {
    assert.equal(bidi(s), s);
  }
});

test('pure Latin comes back byte for byte', () => {
  for (const s of ['hello world', 'npm install --save ittijah', 'v1.2.0']) {
    assert.equal(bidi(s), s);
  }
});

test('Arabic-Indic digits and Arabic punctuation need no isolate', () => {
  for (const s of ['عام ٢٠٢٦', 'الآية (٢٥٥) من البقرة', 'صفحة ٤٥ من ١٢٠']) {
    assert.equal(bidi(s), s);
  }
});

test('harakat stay on their letters', () => {
  const s = 'كِتَابٌ مُحَمَّدٌ';
  assert.equal(bidi(s), s);
  assert.equal(strip(bidi(s)), s);
});

test('empty and whitespace-only text is left alone', () => {
  assert.equal(bidi(''), '');
  assert.equal(bidi('   '), '   ');
});

test('text already isolated is not wrapped twice', () => {
  const once = isolate('report.pdf');
  assert.equal(bidi(`الملف ${once} جاهز`), `الملف ${once} جاهز`);
  assert.equal(isolate(once), once);
});

test('the pass is idempotent', () => {
  for (const s of ['اتصل على +201090201513 الآن', 'افتح https://example.com ثم', 'النسخة v1.2.0 متاحة']) {
    assert.equal(bidi(bidi(s)), bidi(s));
  }
});

// Then the cases it exists for.

test('a phone number inside Arabic is isolated whole, sign included', () => {
  assert.equal(bidi('اتصل على +201090201513 الآن'), `اتصل على ${F}+201090201513${P} الآن`);
});

test('a URL is one isolate, question mark and all', () => {
  assert.equal(bidi('افتح https://example.com/a?b=1 ثم'), `افتح ${F}https://example.com/a?b=1${P} ثم`);
});

test('an email is one isolate, at sign and dots included', () => {
  assert.equal(bidi('راسلني على gamal@example.com'), `راسلني على ${F}gamal@example.com${P}`);
});

test('a Latin phrase is one isolate across its space', () => {
  assert.equal(bidi('استخدم npm install ثم'), `استخدم ${F}npm install${P} ثم`);
});

test('a version string is isolated with its dots', () => {
  assert.equal(bidi('النسخة v1.2.0 متاحة'), `النسخة ${F}v1.2.0${P} متاحة`);
});

test('a clock time is isolated so it cannot reorder', () => {
  assert.equal(bidi('الساعة 10:30 صباحا'), `الساعة ${F}10:30${P} صباحا`);
});

test('brackets stay outside the isolate', () => {
  assert.equal(bidi('الملف (report.pdf) جاهز'), `الملف (${F}report.pdf${P}) جاهز`);
});

test('two separate Latin runs get two isolates', () => {
  assert.equal(bidi('البريد x@y.co وأيضا z@w.io'), `البريد ${F}x@y.co${P} وأيضا ${F}z@w.io${P}`);
});

test('Latin sentence punctuation stays outside the isolate', () => {
  assert.equal(bidi('هل تستخدم npm?'), `هل تستخدم ${F}npm${P}?`);
});

test('dirOf reads the first strong character', () => {
  assert.equal(dirOf('السلام'), 'rtl');
  assert.equal(dirOf('hello'), 'ltr');
  assert.equal(dirOf('  محمد'), 'rtl');
  assert.equal(dirOf('123'), null);
  assert.equal(dirOf(''), null);
  assert.equal(dirOf('(١٢٣)'), null);
});

test('isolate picks the control it was asked for', () => {
  assert.equal(isolate('x', 'rtl'), C.RLI + 'x' + C.PDI);
  assert.equal(isolate('x', 'ltr'), C.LRI + 'x' + C.PDI);
  assert.equal(isolate('x'), C.FSI + 'x' + C.PDI);
  assert.equal(isolate(''), '');
});

test('strip removes every control and reports whether any were there', () => {
  const dirty = `${C.RLM}الملف ${isolate('a.pdf')}${C.LRM}`;
  assert.equal(strip(dirty), 'الملف a.pdf');
  assert.equal(hasControls(dirty), true);
  assert.equal(hasControls('الملف a.pdf'), false);
});
