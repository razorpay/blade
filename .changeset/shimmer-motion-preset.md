---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Shimmer): add Shimmer motion preset for text

New `Shimmer` component that sweeps a light band across Blade text to draw attention to it, for example a nudge link that appears after the user types a large amount.

```jsx
<Shimmer>
  <Link href="#">Big amount? Collect in instalments</Link>
</Shimmer>
```

- Paints only the letters of Blade text inside it (`Text`, `Heading`, `Link`, `Amount`, and labels of components like `Badge` and `Button`). Icons, borders and backgrounds stay still. Shimmer renders no element of its own.
- All text inside one Shimmer shares a single band, so split text like `Amount` sweeps as one.
- Props: `isActive`, `motionTriggers` (`mount` or `in-view`), `repeat` (default 2, or `'infinite'` for loading text), `delay` (motion delay token) and `duration` (`gentle`, `xgentle` or `2xgentle`).
- Respects reduced motion: text stays plain when the user asks for less motion.
- React Native: text pulses (dims and recovers) with the same timing, because native text cannot clip a gradient. `in-view` plays like `mount` on native.

No change for text outside a `Shimmer`. Knowledgebase: new `Shimmer` component doc.
