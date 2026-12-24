---
"@razorpay/blade": minor
"@razorpay/blade-plugin": patch
"@razorpay/blade-mcp": patch
---

feat(Input): add `autoCorrect` and `spellCheck` props to `TextInput` and `SearchInput`

`SearchInput` now sets both to `false` by default, so payment IDs and emails don't get autocorrected or underlined. Pass `autoCorrect={true}` or `spellCheck={true}` to turn them back on.
