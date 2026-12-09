---
'@razorpay/blade': minor
---

feat(blade): `RazorSense` now renders with RazorSense 2.0. Its props, presets and ref are unchanged, so existing screens get the new look on upgrade with no code change:

- `default`: `RazorSenseBackground`'s look, filling the box.
- `zoomed`: the 2.0 thinking glow when the box is a thinking band (at most 320 px tall and at least twice as wide as tall), and `RazorSenseBackground`'s look in a bigger box.
- `circleSlideUp`: `RazorSenseSuccess`'s orb on its own. It rises to where the screen's tick goes and hands over to it, with no badge or check of its own. `onLoad` comes at its first frame, as today, and the orb hands over about 1 s later, as today's circle did. Its rise plays about 2.3x as fast as `RazorSenseSuccess`'s own, so screens that time their tick from `onLoad`, or take `RazorSense` away 1.4 to 1.5 s after mount, keep their timing. The orb grows and shrinks with its box, as today's circle does (its approved size in a 500 x 800 box). A new optional `orbSize` prop, for `circleSlideUp` only, sets its size instead (as `RazorSenseSuccess`'s: 1 its approved size, held between 0.4 and 1.5).
- `bottomWave`: `RazorSenseBottomWave`'s wave. It settles under the chat input laid over the box and pulses as someone types in it. With no input over the box, it drifts in the box.
- `rippleWave`: Ray's Dash film from `RayLoader`, held. Ray charges, dashes and holds the dash in the middle of the box, with no finish, and with reduced motion it shows a still of it. Screens that lay their own spinning Ray mark over it should drop the mark, or Ray shows twice.

For every preset, `rippleWave` included, the props that set up today's shader and video (`startTime`, `endTime`, `zoom`, `panX`, `panY`, `edgeFeather`, the gradient maps and `gradientMapBlend`, `backgroundColor` and the shader settings) are accepted and ignored, with no warning except on `rippleWave` (in development it names them, once as it mounts, so a screen can drop them): a screen that sets them to change the look (an `edgeFeather`, or a `gradientMapBlend` on focus) no longer sees that change. `paused` still holds it still, and `onLoad` and `onError` still fire. `RazorSense` no longer loads a video or images from the CDN, and `preloadRazorSenseAssets` preloads the 2.0 engine instead (for `rippleWave`, Ray's director and Dash film).

Also adds RazorSense 2.0 as components of their own:

- `RazorSenseLoader`: the loading splash.
- `RazorSenseChatBackground`: behind a landing page's chat input.
- `RazorSenseThinking`, `RazorSenseBottomWave` and `RazorSenseChat`: for an assistant chat. `RazorSenseChat` connects the other two with the bottom surge.

Inside a `RazorSenseChat`, a loading `ChatMessage` (`isLoading` with its `loadingText`) drives the thinking as it is. Outside one, `ChatMessage` is unchanged. Web only. Each piece shows a still frame of itself where it can't animate.
