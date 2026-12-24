---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Questionnaire): add `Questionnaire` for the questions an AI agent asks the user

A short form shown one question at a time: single choice rows that answer with one press or a number key, multiple choice, and written answers. Every choice ends with "Something else", where the user types an answer that isn't listed right in the row. `status` covers sending, a failed send with "Try again", the summary once answered, and a question the agent no longer needs. New component only; no existing component changes. The Blade knowledge base gets a Questionnaire page.
