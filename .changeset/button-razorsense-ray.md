---
'@razorpay/blade': minor
---

feat(Button): add `hoverEffect`: `"razorsense"` (RazorSense on hover, on the neutral primary button) and `"ray-investigate"` (on hover a secondary button with the default `color="primary"` widens for Ray, at any size, and he searches with his magnifying glass; more Ray actions will come as new values). Both are web only and fall back to the button's own hover where they can't play (reduced motion, no usable GPU, a ButtonGroup, a full-width button, and for Ray an icon-only button, one its container stretches, or a right-to-left layout). Keyboard focus plays them as hovering does (a click's focus doesn't), with Blade's focus ring kept on top. Their code is downloaded only once the pointer comes within 150px of the button or a keyboard focuses it, not as the button mounts (until it arrives the button keeps its own hover), and their canvases are made only while the pointer is on or near the button, or it's focused from the keyboard.
