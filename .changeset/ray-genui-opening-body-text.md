---
'@razorpay/blade': patch
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

fix(RayChatOutput): draw the opening of a GenUI reply as body text

With `rayChatOutputGenUI`, the first sentence of a reply is no longer drawn as a title. Only the headings in the reply are titles. `RayChatOutput` on its own does not change.
