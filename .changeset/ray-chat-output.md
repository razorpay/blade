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

GenUI's spacing changes with it, for every GenUI app: text sits 16px from a CARD or TABLE, so a card reads as part of the same answer. The ring container's 12px margin was added on top of the spacing contract, so the gaps next to a CARD or TABLE were wider than the contract said:

- After a paragraph, text to a CARD or TABLE goes from 36px to 16px (`textToCardTable`: `spacing.7` → `spacing.2`).
- After a heading, it goes from 20px to 16px (`h3ToCardTable`: `spacing.3` → `spacing.2`).
- A CARD or TABLE to the next section's heading goes from 36px to 24px (`cardTableToNextH3`: `spacing.7` → `spacing.4`).

These are the gaps with RayChatOutput's `TEXT`. GenUI's own `TEXT` keeps its paragraph's 8px bottom margin, which is larger than the new gap, so there text sits 20px from a card or table.
