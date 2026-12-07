---
'@razorpay/blade': patch
---

fix(BaseHeader): wrap a long subtitle inside the header instead of widening it

A `DrawerHeader` subtitle carried no word-break of its own, while the title beside it already did. A value with no natural break in it — an MCP server URL, for instance — therefore sized the header's title column to that value's min-content width. The column refused to shrink, painted past the drawer panel, and the panel's own `overflow: hidden` cut it at both edges, taking the start of the title with it.

The title column can now shrink below its content (`min-width: 0` on web), and the subtitle breaks its words as the title does (`word-break: break-word`), so a long value wraps over lines inside the header. No API change. React Native is unchanged: the shrink is a CSS flex rule with no equivalent there, so the prop is web-only.
