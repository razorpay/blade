---
'@razorpay/blade': minor
---

feat(Charts): new chart look, part 4: Sankey

Part of the chart redesign (Quiet precision). No prop changes. Web and React Native.

- **Flows.** Each flow is a gradient from its source node's colour at 48% (`opacity.600`) to its target node's colour at 24% (`opacity.400`), along the flow. In dark mode 64% to 32% (`opacity.800` to `opacity.500`). A single `linkColorOverride` or `nodeColorOverride` colours both ends. Flows were one flat colour at 55%.
- **Nodes.** 10px wide (`size.10`, was 14px) with 2px rounded corners (`border.radius.2xsmall`): at 10px wide, the 4px corner other marks use would turn the ends into half-circles.
- **Flow ends.** Each flow starts and ends on its nodes' centre lines, under the node, so it tucks under the node's rounded corners with no notch and its gradient starts from the node.
- **Labels.** Unchanged: chips by default, with the name in semibold and the value in muted text, both 12px.
