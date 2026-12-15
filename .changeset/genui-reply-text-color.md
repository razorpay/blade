---
'@razorpay/blade': patch
---

fix(GenUI): GenUI reply text colours and no margin under the last paragraph

In GenUI markdown replies, bold text and h3 and h4 headings now use `surface.text.gray.normal` instead of `surface.text.gray.subtle`, so they stand out from the body text. Paragraphs and list items keep `surface.text.gray.subtle`. Italic text sets no colour of its own and takes the colour around it: gray subtle in body text, gray normal inside bold or a heading. This matches the RAY chat reply colours. List items also get the `Text` medium letter spacing (`letterSpacings[50]`, -0.182px at 14px), the same as paragraphs, and a code block keeps zero letter spacing. h1 and h2 already use `surface.text.gray.normal`. h5 and h6 keep `surface.text.gray.muted`. In a TEXT block outside a card, the last paragraph has no bottom margin, so the space between a reply's last paragraph and a CARD or TABLE is 8px less. Before any other block, the spacing contract keeps the 8px paragraph gap (`spacing.3`). The gap between paragraphs stays 8px. This is a visual change for every app that renders GenUI markdown on web. No API change. React Native has no GenUI markdown renderer.
