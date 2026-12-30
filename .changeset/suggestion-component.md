---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(SuggestionGroup): add `Suggestion` and `SuggestionGroup` for ready-made chat prompts

Prompts a user sends with one press, shown as a line of chips that scrolls sideways (with an edge fade on web), chips that wrap, or numbered rows. New components only; `ChatMessage` is unchanged, and its suggested questions story now uses `SuggestionGroup`. The Blade knowledge base gets a Suggestion page.
