---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(ChatInput): `variant` with a floating bar, Send always shown, `sendIconDirection`, tooltips and a paperclip file button

- `variant`: `default`, `compact` or `floating`. The default is `default`.
  - `default` is the text above a toolbar. It was `size="medium"`.
  - `compact` is the 44 px one-row bar. It was `size="small"`.
  - `floating` is a bar that floats over page content. One 56 px row with 32 px buttons opens into two rows once the text wraps. It has the high raised shadow. It grows 4 px wider and 2 px taller on focus, and the text and the page do not move. It does not grow with reduced motion or on React Native.
- `size` is deprecated. Use `variant`. `size="small"` still gives the compact bar, and `size="medium"` the default box. When both are set, `variant` wins. Blade warns once per mount in development when `size` is set. The next major removes `size`.
- Send always shows on every ChatInput. It no longer hides until there is text or a file. While the box is empty it is a disabled secondary button. With text or a file it is the black primary button. The mic no longer moves into Send's place.
- `sendIconDirection`: `up` (default) or `right`. Use `right` for an input that starts a chat, such as on a home page.
- Without `actionMenu`, the file button is a paperclip. It sits on the left of the toolbar row. It sits on the right, before the mic and Send, when it shares one row with the text (`variant="compact"` or `"floating"`). With `actionMenu` it stays a "+" on the left.
- On web every icon button has a tooltip with the same text as its accessible name. It opens after 2 seconds on hover, and at once on keyboard focus. Other tooltips in ChatInput, such as in `header`, keep Blade's usual delay. React Native has no tooltips.
- Accessible names change, on web and native. Tests that find these buttons by the old names must change:

| Button                      | Old name           | New name    |
| --------------------------- | ------------------ | ----------- |
| Send                        | Submit             | Send        |
| Stop                        | Stop generation    | Stop        |
| File picker                 | Upload file        | Attach file |
| "+" that opens `actionMenu` | Add files and more | Add to chat |
| Retry                       | Retry              | Retry       |
| Mic                         | Voice input        | Voice input |
