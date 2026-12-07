---
'@razorpay/blade': patch
---

fix(DatePicker): show a single date in FilterChipDatePicker and compact date text when a range starts and ends on the same day

A range with both ends on the same calendar day used to repeat the date: the filter chip read `10/11/2026 - 10/11/2026` and the compact text (`displayFormat="compact"`) read `10-10 Nov 2026`. They now read `10/11/2026` (in the configured `format`) and `10 Nov 2026`. The compact text of the range `DatePicker` input changes the same way. Ranges across different days, half-picked ranges and single-selection pickers read as before.
