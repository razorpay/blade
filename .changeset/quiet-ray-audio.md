---
'@razorpay/blade': patch
---

Keep Ray's first audio context creation out of the mic animation frame and ignore idle audio preparation for streams that have been replaced or removed.

Rehearse the mic film during idle preparation when a voice stream is supplied ahead of listening, and release it when the stream is removed and the mic is no longer active.
