---
'@razorpay/blade': minor
---

feat(RayLoader): add `RayLoader`, the Ray loader (secondary). Ray dashes across the box while the page loads, then slides, turns, jumps and drops through the floor (`isLoading`, `onComplete`). A still of his first frame holds his place from the first render while his film loads, and with reduced motion a still of the film shows and nothing of it is downloaded.

`RazorSense`'s `rippleWave` preset is deprecated in favour of `RayLoader` and will be removed in the next major version. It still draws as before, and warns in development as it mounts. To move a screen off it, replace `<RazorSense preset="rippleWave" />`, and any logo or Ray mark drawn over it, with `<RayLoader isLoading={…} onComplete={…} accessibilityLabel="…" />` (it draws Ray, so a mark over it would show him twice), and drop `preloadRazorSenseAssets('rippleWave')`.
