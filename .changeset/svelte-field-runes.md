---
'@razorpay/blade-svelte': minor
---

feat(blade-svelte): export field runes, add a select rune

- `@razorpay/blade-svelte/runes` now exports the field runes an app builds its own fields on, in its own look: `createTextControl` (with `maskValue` and `stripMask`), `createToggle`, `createTooltip`, and the new `createSelectControl`, plus their types and `FieldHint` / `HintProps` / `ValidationState`. Each keeps Blade's behaviour (typing, the caret, focus, form registration, the hint line) and draws nothing.
- New `createSelectControl`: a single-choice field over a native `<select>`, with the same field shell as the other field runes. `required` fails while nothing is picked.
