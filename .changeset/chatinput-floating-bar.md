---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
---

feat(ChatInput): `size="floating"`, Send always shown, `sendIconDirection`, tooltips and a paperclip file button

- `size="floating"`: a bar that floats over page content. One 56 px row with 32 px buttons that opens into two rows once the text wraps, with the high raised shadow. It grows 4 px wider and 2 px taller on focus, without moving the text or the page; no grow with reduced motion or on React Native.
- Send always shows on every ChatInput, instead of hiding until there is text or a file. While the box is empty it is a disabled secondary button. With text or a file it is the black primary button. The mic no longer moves into Send's place.
- `sendIconDirection`: `up` (default) or `right`. Use `right` for an input that starts a chat, such as on a home page.
- Without `actionMenu`, the file button is a paperclip: on the left of the toolbar row, and on the right before the mic and Send when it shares one row with the text (`size="small"` or `"floating"`). With `actionMenu` it stays a "+" on the left.
- On web every icon button has a tooltip with the same text as its accessible name. It opens after 2 seconds on hover, and at once on keyboard focus. No tooltips on React Native.
- Accessible names change, on web and native: "Submit" is now "Send", "Stop generation" is "Stop", "Upload file" is "Attach file", and the "+" that opens `actionMenu` is "Add to chat" (was "Add files and more"). Tests that find these buttons by the old names must change.
