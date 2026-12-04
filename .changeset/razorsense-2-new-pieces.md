---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(blade): RazorSense 2.0's big piece and success moment. `RazorSenseBackground` is the login page's big RazorSense as a page background: it fills its box, draws only the part of the piece inside it, and plays its loop, drift and colour loop on one canvas. `RazorSenseSuccess` is the success orb rising into place, then turning into Blade's success badge with its check; it plays once when it mounts and calls `onComplete`. Its `orbSize` sets the orb's settled size as a factor of its tuned size, from 0.4 to 1.5 (the dashboard's all-clear card uses 0.47). With `showBadge={false}` it has no badge of its own: the orb and its white tick fade out, and `onSettle`, called as the tick lands, tells a screen to bring in its own badge (the dashboard's all-clear card: `showBadge={false}`, `orbSize={0.47}`). Its `playbackRate` plays the whole piece faster or slower (as `RazorSense`'s `playbackRate`), `onSettle` and `onComplete` with it (the dashboard's all-clear card: 1.725; held between 0.5 and 2). Both follow Blade's color scheme, each with its own light and dark tuning. Paused from when it mounts, `RazorSenseBackground` shows its still and uses no GPU memory until it plays.
