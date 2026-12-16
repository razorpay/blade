---
'@razorpay/blade': minor
---

feat(GenUI): text sits 16px from a CARD or TABLE

The ring container's 12px margin was added on top of the spacing contract, so the gaps next to a CARD or TABLE were wider than the contract said. Every GenUI app gets the tighter gaps, so a card reads as part of the same answer:

- After a paragraph, text to a CARD or TABLE goes from 36px to 16px (`textToCardTable`: `spacing.7` → `spacing.2`).
- After a heading, it goes from 20px to 16px (`h3ToCardTable`: `spacing.3` → `spacing.2`).
- A CARD or TABLE to the next section's heading goes from 36px to 24px (`cardTableToNextH3`: `spacing.7` → `spacing.4`).

These are the gaps with RayChatOutput's TEXT. GenUI's own TEXT adds its paragraph and heading margins on top.
