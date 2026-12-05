# Ittijah · اتجاه

> Part of a set of small, dependency-free Arabic tools: **[أدوات عربية](https://gamal215.github.io/arabic-tools/)**.

**Bidi-safe text for Arabic UIs.** Put a phone number, a URL, a version or a Latin word inside Arabic and it can jump to the wrong end of the line, or drag the punctuation with it: `+` ends up after the digits, brackets close on the wrong side, `v1.2.0` splits. The fix is a pair of invisible Unicode isolate characters around the left-to-right run. This package inserts them, and only where they are needed.

Zero dependencies. Node 18 or newer. 19 tests.

```js
import { bidi } from 'ittijah';

bidi('اتصل على +201090201513 الآن');
// 'اتصل على ⁨+201090201513⁩ الآن'   (⁨ and ⁩ are U+2068 and U+2069)

bidi('الملف (report.pdf) جاهز');
// 'الملف (⁨report.pdf⁩) جاهز'      brackets stay where the reader expects them
```

---

## The bug this is for

Arabic is right to left. A Latin word, a phone number or a URL inside it is left to right. Unicode handles the meeting point with a bidirectional algorithm that every browser implements, and it gets most cases right. The cases it gets wrong are the ones that matter on a real screen:

| What you write | What renders |
| --- | --- |
| `اتصل على +201090201513` | the `+` jumps to the far side of the number |
| `الملف (report.pdf)` | the bracket pairs mirror into the wrong places |
| `الإصدار v1.2.0 متاح` | the version can split and reorder around the dot |
| `الساعة 10:30` | the colon can travel |

The standard fix is to wrap the left-to-right run in an isolate: `U+2068` (first-strong isolate) before it and `U+2069` (pop directional isolate) after. Almost nobody does it by hand, because it means editing strings with characters you cannot see, and it is easy to wrap too much and break clean text.

`bidi()` does that pass for you, and it leaves everything else exactly as it was.

## What it does

Walks the string. If the first strong character is not right-to-left, the text comes back unchanged. Otherwise it isolates each left-to-right run: letters and digits, the punctuation that belongs to them (`.` `,` `:` `/` `?` `@` `#` `%` `&` `+` `-` `$` and friends), and a single space between two left-to-right words, so `npm install` is one isolate and not two.

Brackets, quotes and sentence punctuation stay outside the isolate, which is where they belong: `(⁨report.pdf⁩)` mirrors correctly, and `⁨npm⁩?` keeps the question mark on the right side.

## What it does not do

- **It does not implement the Unicode bidi algorithm.** The browser still does that. This only inserts the isolates that stop a run from bleeding into the line around it.
- **It does not run on HTML or JSX.** Apply it to text nodes and attribute values, not to markup: `<b>` would get its tag name isolated. If you build strings, run it last, on the text.
- **It does not touch Arabic-Indic digits.** `عام ٢٠٢٦` and `صفحة ٤٥ من ١٢٠` are already correct and come back byte for byte.
- **It does not fix a right-to-left run inside an English page.** For that, `isolate(text, 'rtl')` wraps it in `U+2067 … U+2069`, and you place it yourself.
- **It does not add `LRM`/`RLM`.** Those are exported as `C.LRM` and `C.RLM` for the rare boundary you need to pin by hand.
- **It is not a line breaker.** Long mixed text still wraps wherever the browser decides.

## API

| Function | What it does |
| --- | --- |
| `bidi(text)` | Isolate every left-to-right run inside right-to-left text. Pure Arabic, pure Latin and already-isolated text come back unchanged, and the pass is idempotent. |
| `isolate(text, dir?)` | Wrap text in one isolate: `'rtl'` → `U+2067`, `'ltr'` → `U+2066`, default `U+2068`. Already isolated text is returned as it is. |
| `dirOf(text)` | `'rtl'`, `'ltr'` or `null`, from the first strong character. Digits alone decide nothing. |
| `strip(text)` | Every bidi control removed, for storing or indexing what you display. |
| `hasControls(text)` | Whether any bidi control is present. |
| `C` | The control characters by name: `LRI RLI FSI PDI LRM RLM`. |

## Install

There is no npm package. Copy `src/index.mjs` into your project, or import it from this repo:

```js
import { bidi } from './ittijah/src/index.mjs';
```

## Test

```
node --test test/*.test.mjs
```

The tests start with the text that must not change: clean Arabic, clean Latin, Arabic-Indic digits, harakat, already-isolated strings. Then the cases the package exists for.

## From a CDN, without npm

jsDelivr serves this repo directly, so you can use it without cloning:

```js
import { bidi } from 'https://cdn.jsdelivr.net/gh/gamal215/ittijah@main/src/index.mjs';
```

## License

MIT. Copyright (c) 2026 Gamal Ayman (جمال أيمن). See `LICENSE`.
