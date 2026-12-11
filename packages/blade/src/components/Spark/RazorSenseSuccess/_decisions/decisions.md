# RazorSenseSuccess (Rzp Glass Success Animation 2.0)

Success-blob's 'Success piece' as its own component: success 1's orb rises into place with its white tick, then shrinks and fades as Blade's success badge pops in where it was and the tick turns into the badge's check. Razorsensation's pack: `send/razorsense-blade/success-glass` (its README has every number); light and dark are each its own tuning.

## Why a component of its own

- `outcome` on `RazorSenseChat` plays success on the chat's strip. This is a standalone moment, where a success badge belongs (a payment received, a setup done), and it ends on Blade's own badge. The 2.0 twin of the old `RazorSense` preset `circleSlideUp`, so its story, Rzp Glass Success Animation 2.0, sits under Rzp Glass Success Animation.
- It plays once when it mounts and calls `onComplete` (as the loader does); a new `key` plays it again. No trigger prop: mounting it is the moment. In the layout it's the badge's size (80 px); the orb rises from below it, over what's there.
- Props: `accessibilityLabel` (an image named "Success"), `onComplete`, and the ones every 2.0 component takes but `scale`: the badge is Blade's true 80 px.

## How it plays

- The comp is the orb alone on its own 916 x 1692 comp px canvas. Everything else in the pack's document draws nothing (the card's field, its big bands, the strip, mattes only they used) and is dropped. Blade's engine draws it within 0.03-0.10/255 of the pack's canvas frames (mean, light and dark), both on its own ground and on a clear canvas over the page: it's drawn clear, so it sits on any page.
- The badge and tick are HTML over the canvas, from success-blob's overlay.js (`successOverlay.ts`): the tick drawn in on the orb, then turning into the check (its size, stroke, shape, colour and place) as the badge pops in on Blade's ease. Blade's tokens: the circle `feedback.background.positive.subtle`, the check `feedback.icon.positive.intense`. Once the tick is the check, Blade's own `CheckIcon` (xlarge) takes its place: the same shape (its centreline, stroke 2, round).
- The orb's canvas is 440 x 812 CSS px at 1 device px per CSS px (the orb is blurred about 100 CSS px; the tick and badge are HTML, sharp at any density). Its engine and GPU memory go as soon as the orb is gone (3.36 s); the badge stays as plain HTML.

## Still and reduced motion

- **Its still is the badge with its check: its end, in HTML.** An image of the orb would stop on a moment that never resolves; the piece's point is the badge.
- No WebGL2, a software GPU, its engine failing, no first frame within 0.8 s of its start, its frames held by its GPU for 0.8 s once it draws, or on screen 2 s without starting (a success doesn't wait on a GPU compiling or on a line): `onError`, and the badge pops in alone with its check (the overlay with the tick off), then `onComplete`.
- **It doesn't wait in line, and its waits count from its start** (24 Nov, the device test's "all together": its 0.8 s counted from its mount ran out while it waited behind six other pieces, ~2.3 s on an Intel UHD laptop, or below the fold till it was scrolled to: only the badge played, on both laptops). It starts as soon as it's on screen, past every other RazorSense in line (startQueue's urgent turn: its engine made a step at a time all the same), and its clock holds till its first frame and while its GPU holds frames back, so the orb plays whole from its start. Measured after: all seven together, 7 of 7 live, the orb drawn 0.96 s after mount on Metal.
- Reduced motion: the badge with its check at once, and `onComplete`.

## Its label (2026-11-24)

- The user: the piece is exactly as the RazorSense system made it, and "the text there under it that comes later will be toggleable and can also be editable to whatever text. That is the component piece." So the text is the component's: `label` (any text; without it, the badge alone), Blade's large heading, 20 px (`spacing.6`) under the badge, as today's success card has it (its `gap`; the PR review: this said 24 px, which is `spacing.7`).
- Its beat: success-blob's piece has no text of its own (its page hides the chat's text while the piece plays), so the label takes its beat from the badge's, as today's success card brings its heading in after its badge: 0.3 s after the badge starts popping (2.86 s light, the same in dark), fading in and rising 20 px over 0.5 s on an ease-out. It's never shown before the orb has become the badge, and it's in its place from the start, so nothing moves when it comes in.
- Reduced motion and no WebGL2: the badge, its check and its label (at once with reduced motion; with the badge's pop where it can't animate).
- The story only sets it: its controls are the label's text and on / off.

## Its orb's size (2026-12-02)

- The user, through the Cards revamp: `orbSize` (default 1, as tuned) scales the orb's settled size, as the cards page plays it (`cards.html`'s `acPlay`).
- In the orb's comp (Comp 3, `cmvkmldz1`), every `s:sDrop:s` key from its arrival (`moments.top`, 1.66 s) on is multiplied by it, and so are its blur keys (`s:sDrop:bh` and `bv`) from that moment. The rise's first key stays as tuned, so it still comes in big and settles smaller. The white tick over it (`tick.size`, `tick.stroke`) scales with it; the check it turns into, and the badge, stay Blade's.
- It's one factor for both modes, on each mode's own tuned arrive size (light 0.6, dark 1). A card uses 0.7. It's held between 0.5 and 1.5.
- At 1 the tuned document and piece are used as they are, so `RazorSense`'s `circleSlideUp` (the orb alone, at 1) is unchanged.

## The dashboard's all-clear card (2026-12-04)

Cards Blade measured the card (`showBadge={false}`, `orbSize={0.7}`, `playbackRate={1.725}`) against the cards prototype (`cards.html`'s `acPlay` / `acDraw`). Measured again here, frame by frame in Chrome, light and dark:

- **Its size.** The prototype draws the orb's comp at 0.32 CSS px per orb px (`AC_DEF.k`) where `RazorSenseSuccess` draws it at 0.4802 (`cssPerComp`), and its settled size x 0.7 (`fs`) from its arrival on, as `orbSize` does. Settled, the prototype's orb is 0.32 / 0.4802 x 0.7 = 0.47 of the tuned size: 80 px across in its card (light, 10/255 over the ground), against 117 px at `orbSize` 0.7. `orbSize`'s range now goes down to 0.4 and the card uses 0.47, settled within a few px of the prototype's. 1 stays the reviewed size, and `RazorSense`'s `circleSlideUp` keeps its own floor of 0.5 when it sizes the orb from its box. Its rise is still at its tuned size (`orbSize` sizes it from its arrival on, as the prototype's `fs` does); the prototype's rise is at 0.67 of it, its whole comp being smaller.
- **A replay's start.** Click to first frame, on a page kept busy 12 ms a frame (a dashboard's cards replaying their intros together): 246-288 ms, against 120-175 ms on a quiet page. The engine is made a step at a time, each step waiting for an idle moment, and a busy page has few. An urgent turn (`RazorSenseSuccess`) now makes it a step a task, not waiting for idle (still one step a task, so the page renders between them): 144-158 ms busy, 88-116 quiet. The prototype's own player starts ~35 ms after `acPlay`; the rest of `RazorSenseSuccess`'s is React's remount (~35 ms) and the engine.
- **Its glow at the end.** It doesn't linger in the prototype: both orbs fade on the same keys (`s:sDrop:op` 1 to 0 over 2.46-3.36 s), the prototype's glow showing 0.44-1.76 s after a replay (light) and 0.40-1.52 s (dark), `RazorSenseSuccess`'s 0.68-1.86 s and 0.62-1.67 s, ~1.1 s each; nothing over 2 / 255 is left in the prototype's card after its fade. So its timing is unchanged.
