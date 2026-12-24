---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Plan): add `Plan` and `QueueItem` for an AI agent's planned steps

A foldable checklist of the steps an agent intends to take, with a header that shows a blue star while it works, a blue dot when done, a grey ring when it was interrupted, and a count such as "2 of 4 done". Each `QueueItem` is to do, in progress, interrupted or done. New components only; no existing component changes. The Blade knowledge base gets a Plan page.
