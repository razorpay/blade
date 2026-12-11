---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(RayChatOutput): add `RayChatOutput` and `rayChatOutputGenUI`

Draws RAY's chat text (an AI assistant's Markdown reply) the way RAY's chat looks, all on Blade tokens:

- the opening paragraph's first sentence (the answer) as the main title from its first word, short replies included, so a streaming reply never restyles what it has drawn; RAY's "Fetching …" progress line stays body text;
- TASA Orbiter 20/26 titles;
- Inter 14/24 body and 14/26 lists;
- 12 / 16 / 24 gaps.

It tidies RAY's JSON wrapper, literal `\n` and emoji before drawing. `rayChatOutputGenUI` makes GenUI draw its `TEXT` this way. Web only.
