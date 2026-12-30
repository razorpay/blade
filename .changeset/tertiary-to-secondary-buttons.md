---
'@razorpay/blade': patch
'@razorpay/blade-core': patch
---

refactor(Button): use `secondary` instead of `tertiary` for Blade's built-in buttons

- Updates the buttons inside `Pagination`, `DatePicker`, `TimePicker`, `CardHeaderIconButton`, `Preview`, `Toast` and `GenUI`, and `Button` in the `trailing` slot of `Modal`, `Drawer`, `BottomSheet`, `Dropdown`, `Menu` and `Accordion` headers
- No visual change: `secondary` and `tertiary` look the same today
- No API change: `variant="tertiary"` still works on `Button`
