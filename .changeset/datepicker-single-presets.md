---
'@razorpay/blade': minor
---

feat(DatePicker): presets for single-date selection, and a controlled `preset` / `onPresetChange` pair

- `presets` now render for `selectionType="single"` too (web): a list beside the calendar on desktop and chips under the month in the mobile bottom sheet, as range does today. A single preset's `value` returns one date, counted from the date it receives. A preset that returns `null` is the Custom item.
- New optional `preset` / `onPresetChange`: the selected preset's label as controlled state, so a picked preset (e.g. "In 30 days") still shows as selected when the picker is reopened later. `preset` holds the label, so preset labels must be unique. Without it, the selected preset is matched from the date, as before.
- `showFooterActions={false}` now applies a single preset and closes the card on pick, as it does for range. Picking Custom keeps the card open so a day can be chosen. Apply / Cancel stays the default.
- Single presets whose date falls outside `minDate` / `maxDate` (or is excluded by `excludeDate`) are disabled.
- The presets column scrolls within the calendar's height instead of making the card taller.

**Visual change for range pickers using `displayFormat="compact"`:** with a preset selected, the field now shows the preset's label followed by the dates it stands for as small muted trailing text (e.g. "Past 7 days   3-10 Dec 2026"). Before, it showed the label alone. Single and range now mean the same thing by compact. The trailing date is shown whole or not at all: it hides when it does not fit beside the full label. `FilterChipDatePicker` is unchanged and stays label-only.

React Native: single-date presets will follow on the same API; this release changes web only.
