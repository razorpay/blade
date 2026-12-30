---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(ActionListItem): add `preview` prop

- `preview` draws a sample of the option above the title, for example a font name written in that font. The title becomes a small caption under it
- The preview is hidden from screen readers, so the title stays the name of the item
- Not supported with `isVirtualized` on web
