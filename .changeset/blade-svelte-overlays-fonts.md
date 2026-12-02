---
'@razorpay/blade-svelte': minor
'@razorpay/blade-plugin': patch
---

fix(blade-svelte): modals no longer make the page inert, so partner popups stay clickable; icon font without `wawoff2`; font files exported

- **Overlays (action needed on upgrade)**: an open Modal, BottomSheet or Drawer no longer makes the page inert. Put `inert={isModalOpen()}` (new, from `/components`) on what a modal must block, inside the provider or beside it; without it, a screen reader can still reach the page behind the modal. Blade leaves the rest of the page alone, so a partner SDK's popup added to `<body>` (Apple Pay's QR sheet in Chrome) stays clickable.
- **Inputs**: fill, border and focus ring animate as Blade React's `baseInput` (over `xgentle`, `emphasized`, the ring growing out of the box), and the ring's colour no longer fades in from the text colour. TextInput's 4px edge padding moves from the box onto the part at each edge, so the control, and the browser's autofill tint, reaches the field's frame.
- **PhoneNumberInput**: no clear button, and `onClearButtonClick` is gone: a phone number is not a search term. An app that passed `onClearButtonClick` drops it.
- **Icon font**: the vite/webpack plugin writes the WOFF2 with Node's own Brotli (and WOFF2's `glyf` transform) and drops `wawoff2`, whose bundled Brotli decoder has an out-of-bounds write advisory.
- **Fonts**: `@razorpay/blade-svelte/fonts/*` exports the font files `blade.css` loads (`inter-regular.woff2`, `inter-medium.woff2`, `inter-semibold.woff2`, `tasa.woff2`), for a page that registers the faces itself (with `FontFace`) instead of loading `blade.css`.
