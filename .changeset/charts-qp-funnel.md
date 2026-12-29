---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(FunnelChart): new look, and a horizontal orientation

Part of the chart redesign (Quiet precision). Web only, as before.

- **New look.** One band flowing from step to step, each step easing smoothly from its own count to the next one's, instead of straight trapezoids. Each step is a step deeper of the funnel's colour (`opacity.500` to full in light, `opacity.600` to full in dark), with 4px gaps (`spacing.2`) between steps and 4px corners (`border.radius.xsmall`) at the funnel's two ends.
- **Labels.** Each step shows its count in a chip, its share of the first step inside the band (or just outside when the band is thin) and its name, all 12px. In a horizontal funnel too narrow for its counts, all of them switch to a short form (48210 to 48K) so labels never overlap; the exact count stays in the tooltip. Screen readers still read each step as "name · count · share".
- **Hover.** Hovering a step fades the others to 24%, as every chart does, instead of darkening the hovered step. The fade eases over 200ms (`motion.duration.quick`, `motion.easing.standard`), in and out, and is instant with reduced motion. The tooltip appears at the hovered step.
- **`orientation`** on `ChartFunnelWrapper`: `vertical` (default, the same direction as before) or `horizontal`, which flows left to right with counts above and names below.
