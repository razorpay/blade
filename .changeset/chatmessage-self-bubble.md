---
'@razorpay/blade': patch
---

feat(ChatMessage): restyle the self message bubble on web and React Native

This is a visual change for every `ChatMessage` with `senderType="self"`, on web and React Native. No API change.

- Fill: `feedback.background.neutral.subtle` (was `surface.background.gray.intense`)
- Text: `surface.text.gray.subtle` (was `surface.text.gray.normal`)
- Corners: `border.radius.large` (16px) on all four corners, unchanged in size
- Padding with a text child: `spacing.4` (12px) top and bottom, `spacing.5` (16px) left and right (was `spacing.4`, 12px on all sides)
- No shadow and no border (was `thin`, `surface.border.gray.muted`)
