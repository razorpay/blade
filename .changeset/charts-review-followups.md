---
'@razorpay/blade': patch
---

fix(Charts): three small fixes to the new chart look

- **Line, React Native.** The fill under a line now ends at zero, as on web. With values below zero it ran down to the bottom of the chart.
- **Funnel.** In a vertical funnel too narrow for it (under about 260px), a step's share beside the band is left out instead of being drawn over the step's name.
- **Donut.** A donut with more slices than there are chart colours (45) starts the colours again. On React Native it crashed.
