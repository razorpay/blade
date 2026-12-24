---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Trace): add `Trace` and `TraceItem` for showing an AI agent's steps

`Trace` is a titled, folded list of agent steps. Each `TraceItem` has a status marker (pending, running, completed, error, approval, interrupted, or a thought), a verb and what it acted on, and can open to show details such as output. New components only; no existing component changes. The Blade knowledge base gets a Trace page.
