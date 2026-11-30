---
'@razorpay/blade': patch
---

feat(ChatMessage): restyle the web self message bubble

This is a visual change for every web `ChatMessage` with `senderType="self"`. No API change.

- Fill: `feedback.background.neutral.subtle` (was `surface.background.gray.intense`)
- Text: `surface.text.gray.subtle` (was `surface.text.gray.normal`)
- Corners: `border.radius.large` (16px) on all four corners, unchanged in size
- Padding with a text child: 10px top and bottom, 14px left and right (was `spacing.4`, 12px on all sides). 10px and 14px are not on the spacing scale.
- No shadow (was `0px 0.5px 4px 0px`) and no border (was `thin`, `surface.border.gray.muted`)

React Native is unchanged.
