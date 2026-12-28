---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

fix(Charts): areas no longer stack by default, legends follow series order, Sankey numbers are exact

- **ChartArea no longer stacks by default.** `stackId` used to default to `1`, so two or more areas without a `stackId` were silently stacked: a "Last year" line drew at the sum of both series, not at its own value. Each area now draws from zero unless you pass a `stackId`. **If your chart is meant to be stacked, pass the same `stackId` to each `ChartArea`** (for example `stackId="1"`). Applies to web and React Native, and to GenUI area charts.
- **ChartLegend lists series in the order they are drawn.** Recharts 3 sorted legend items alphabetically, so a bar chart drawing UPI then Cards showed "Cards, UPI". Pass `itemSorter` to `ChartLegend` to sort them yourself.
- **ChartSankey default values are exact and match Blade Amount.** 4,10,000 showed as "4.09L" because of a floating-point error; it now shows "4.1L". Thousands use "K" (74.4K), as Amount does, instead of "k".
