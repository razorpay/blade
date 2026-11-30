---
'@razorpay/blade': patch
---

fix(GenUI): GenUI reply text uses the normal gray text colour

Markdown reply text in GenUI (paragraphs, list items, bold and italic) now uses `surface.text.gray.normal` instead of `surface.text.gray.subtle`, so it is darker. List items also get the `Text` medium letter spacing (`letterSpacings[50]`, -0.182px at 14px), the same as paragraphs. Headings, code, blockquotes, charts, tables and cards are unchanged. This is a visual change for every app that renders GenUI markdown on web. No API change. React Native has no GenUI markdown renderer.
