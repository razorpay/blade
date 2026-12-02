---
'@razorpay/blade-svelte': minor
---

feat(blade-svelte): export field runes, add a select rune, stop pre-placing mask delimiters

- `@razorpay/blade-svelte/runes` now exports the field runes an app builds its own fields on, in its own look: `createTextControl` (with `maskValue` and `stripMask`), `createToggle`, `createTooltip`, and the new `createSelectControl`, plus their types and `FieldHint` / `HintProps` / `ValidationState`. Each keeps Blade's behaviour (typing, the caret, focus, form registration, the hint line) and draws nothing.
- New `createSelectControl`: a single-choice field over a native `<select>`, with the same field shell as the other field runes. `required` fails while nothing is picked.
- `format` masks show a delimiter only once a character follows it: `#### #### #### ####` with `41111111` reads `4111 1111`, no longer `4111 1111 `. Typing at the end of a masked field keeps the caret at the end. A delimiter before the first `#` still shows on an empty field.
