# Ray

Ray is Razorpay's AI mascot: a small character that sits on the chat input, idles, watches what's typed, looks at the pointer, flips a coin when clicked, and plays the states of an answer while it's being worked on (searching, thinking, reading, calling a tool, writing a plan, working). He also shows how an answer ended, goes offline with the app and holds a mic while the page listens. He's drawn by Ray Studio's engine, the same code the dashboard prototype and Ray Studio's films page play, so what's tuned there is what ships here.

## Design

- Ray Studio (ray-spec): the engine, the canon scripts and the films, with the tuned values every film reads.
- Figma: the watch, nudge and hide frames (the typing and hop moves), and each film's frames.
- Flow 10.5 is the reference for the states, their order and the hand-overs between them.

## API

```jsx
import { Ray, ChatInput } from '@razorpay/blade/components';

const inputRef = useRef(null);

// on the chat input: dashes in on the landing, idles, watches the caret while typing (and nudges when it stops), hops off when a question is sent
<Box position="relative">
  <Box position="absolute" bottom="100%" right="spacing.10">
    <Ray entrance="dash" idle="rotate" watchedInputRef={inputRef} isVisible={!isAnswering} />
  </Box>
  <ChatInput ref={inputRef} … />
</Box>

// in the answer's row: its states, handing over mid-move; at rest between them; drops out when it's done, and the row closes up
<Ray state={step} idle="rest" isVisible={!isDone} shouldUnmountWhenHidden shouldReactToPointer={false} />

// back on the chat input: how the answer ended (once), offline with the app, a mic while the page listens (its own stream)
<Ray idle="rotate" watchedInputRef={inputRef} isVisible={!isAnswering} outcome={outcome} isOffline={isOffline}
  isListening={isListening} voiceStream={voiceStream} />
```

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `entrance` | `'none' \| 'dash'` | `'none'` | How he arrives on mount. `dash` is the dashboard's landing: he dashes in along the surface from its left (from 200px inside the input's left edge when `watchedInputRef` is given), brakes, hops into place and starts his idle. Typing, the hop or an answer cuts it short. Skipped when he starts hidden, with reduced motion, and when his idle is Sleep (he's found asleep). |
| `state` | `'idle' \| 'searching' \| 'thinking' \| 'reading' \| 'calling' \| 'writing' \| 'working'` | `'idle'` | What he's doing. The answer states are his films (`thinking` the same magnifying glass as `searching`; `reading` the box with the papers); going from one to the next hands him over mid-move. |
| `idle` | `'rotate' \| 'rest' \| 'coffee' \| 'look' \| 'cash' \| 'reading' \| 'sleep' \| 'time-of-day'` | `'look'` | His idle while `state` is `idle`. A named idle renders the same every time; `rotate` and `time-of-day` are opt-in (they choose for him and use `localStorage`). `rotate` takes the next of coffee → look → cash → reading → sleep on each page load. `rest` keeps him at rest. `time-of-day` picks one by the viewer's clock as each Ray appears, and checks again every half minute while he's up: the nightcap (Sleep) only 9pm–6am and likeliest then, never Coffee then; Coffee likeliest 7–10am; evenly otherwise, and not the last load's idle again unless it's the hour's favourite (`blade-ray-idle-time`). `sleep` is the sleep cycle: found asleep with the nightcap on, he wakes after about 10 s, looks around, and nods off again after a minute with nobody near; a pointer near him or a click wakes him. |
| `size` | `'small' \| 'medium'` | `'medium'` | His box, the room he takes in the layout: 38 × 31.51px (a side panel) or 48 × 39.8px (the dashboard and chat). |
| `isVisible` | `boolean` | `true` | `false`: he hops up and drops behind the surface he sits on; `true` again brings him back up out of it. Whatever he's playing finishes its bit first. |
| `shouldUnmountWhenHidden` | `boolean` | `false` | With `isVisible={false}`, his box is removed too once he has hopped off, so the row he sat in closes up (as Fade and Move); `isVisible` back lays it out again and he comes up out of the surface. Off by default because the layout shifts. |
| `watchedInputRef` | `RefObject<HTMLElement>` | – | The field he watches: with text and focus he leans out to the caret and follows it. After 10 s with no typing he nudges (a look straight out, then back to the caret); typing during it takes him straight back to watching. There's no prop for the nudge: it comes with `watchedInputRef`. |
| `shouldReactToPointer` | `boolean` | `true` | The hover look (he looks at the pointer anywhere on the page) and the coin flip on click. It works on every idle and while he watches what's typed. Look around and Cash flip at once; Reading box and Coffee first finish what they're doing; Sleep wakes him first. |
| `accessibilityLabel` | `string` | – | A status region (polite live region) whose text is this label while he's visible, announced as it changes; his picture is hidden from assistive tech. Leave unset when he's decorative. |
| `isOffline` | `boolean` | `false` | Offline: grey, his eyes twitching, a glitch every few seconds. Back to `false`, he jumps back online. Wins over everything else. |
| `isListening` | `boolean` | `false` | A mic whips out and he listens; back to `false`, it whips back in. |
| `voiceStream` | `MediaStream` | – | The page's own voice input, for the mic's level. He reads its level once a frame and never opens a mic himself. |
| `outcome` | `'success' \| 'error'` | – | How the answer ended, played once when set: Success (a jump with confetti, a little dance) or Error (a sigh, a slow shake, red as he shakes). Waits for an answer's states to end and for him to be back on his surface. Set again after clearing it to play again. |
| `testID`, styled props | | | As other Blade components. |

### Naming

- **`shouldReactToPointer`, not `isInteractive` or `onClick`.** Blade makes a component interactive from its handler, and no Blade component has a public `isInteractive`. Ray's pointer look and coin flip are a delight with nothing for the app to do: no handler to derive them from, and an `onClick` would ask for keyboard access to a click that does nothing. So the prop is named for what it does, on by default, and off where he only shows what's happening (an answer's row).
- **`state` and `idle`, kept apart.** `state` is what the answer is doing and `idle` is what he does when nothing is, so a chat-input Ray needs only `idle` and an answer row only `state` (with `idle="rest"`). One `idle` prop covers both a named idle and the two choosers, without a second prop that matters for two of its values. The choosers' `localStorage` use is opt-in and documented.
- **`watchedInputRef`, not `inputRef`.** In Blade, `inputRef` is a component's own input (TimePicker's); this is a field he watches.
- **`thinking` and `searching`: two names, one film** (the magnifying glass). An answer's plan names its steps (thinking, reading, …), so an app passes them as they are, with no mapping of its own. `reading` is Reading box's film, an idle too, here as an answer state.
- **`isOffline`, `isListening`, `voiceStream`, `outcome`: RazorSense 2.0's names,** so a page passes one set to both and they show the same thing. `outcome` is how the answer ended, played once on his seat, not something he stays in, so it isn't a `state`. `voiceStream`, not a mic of his own: Blade's ChatInput has no voice input, so the page owns the mic (and its permission prompt) and hands its stream in; each component only reads levels from it, inside its own frame loop, with no React update per frame.

His box is his rest footprint and never changes size (unless `shouldUnmountWhenHidden` removes it once he's hidden). Everything he does around it (props, a coin in the air, the hop) draws outside it without affecting layout, so the parent must not clip it. To the right of his box and below it, his drawing stops 1 and 0.75 of his widths out (what he draws there reaches 0.38 and 0.27), so in a scrolling parent he adds at most that much scroll room. Above him and to his left it runs on, since nothing scrolls there.

## How it's built

- `engine/` is **generated** by `ray-spec/studio/blade/export.mjs` from Ray Studio: the engine (`rayCore.ts`), its stateful helpers (flip, nightcap, wardrobe, tour), the canon scripts, the films and the tunes. It's never edited here: Ray Studio changes and is exported again.
- Each film keeps its page's own code and runs against `FilmHost`, a stand-in page: its canvases, a message channel for the `ready / start / leave / left / done / …` protocol, its saved tune, the stage's size. No iframes.
- `RayPlayer` is his own Ray for what has no film: rest, Look around, the hop, the typing watch, the hover look, the coin flip and Success.
- `RayEntrance` is the landing dash, on a canvas of its own wide enough for the run; his own Ray takes him from rest on the frame it ends.
- `RayMount` directs. Answer films hand over mid-move, and while the next film hasn't drawn yet, his own Ray holds the pose the last one left him in. A film takes him from rest and gives him back at rest, where both draw the same frame.
- **Nothing new happens in a frame he's seen in.** A film loaded ahead draws one frame unseen as it loads, then sleeps (`FilmHost.rehearse`), so its one-off first-frame work (its canvases' first draws, its WebGL lens drawn the first time, a shader program built) isn't in the frame it takes him in. Films load in short steps, a task each (their first mount was a 47–80 ms task with a CPU 4x slower, now 2–8 ms). Searching's lens shader is built in the background where the browser can (`KHR_parallel_shader_compile`), and its WebGL context is made a quarter second after it's ready. The coin flip's physics are made ahead, once a page in idle time, only for a Ray that can be clicked. Success is worked out in idle time once `outcome` asks for it, and the voice's audio is set up in idle time as `voiceStream` is handed over. A Ray that appears later (a button's) can have its code and a state's film fetched ahead while the page is idle (`loadRay`, internal: code only, nothing made). A first hover's slowest frame went from 25–40 ms to under 10 ms on a Mac, and from 83–97 ms on a Windows GTX 1650 to 14–21 ms.
- **A film still loading never holds him up.** If what's asked of him changes first (he's hidden, typing starts, the answer or his idle moves on), it's let go and he goes on at once; a film he still wants is waited for up to 8 s, then he rests instead. An idle film plays its exit first (1.6× quick for typing and the hop). The flip always plays out.
- **One frame loop for the page** (`rayFrames.ts`, every Ray's and every Ray loader's): every Ray first reads what it needs measured (where it is, the caret), then every Ray draws, so no read comes after another's writes. It paces itself (`rayPace.ts`): when a frame's work takes more than a quarter of the time between frames, every Ray draws every other frame (then every third, …), never under 30 fps, going back up once it fits in a fifth. A fast machine draws every frame; a slow one keeps the page responsive with his look unchanged, only less smooth. This was chosen over a flat 60 fps cap or dropping the glow, which costs nothing now that his canvas is cropped. The loop pauses while he's off-screen.
- **His canvases cover only what he draws on.** His own Ray's canvas covers about twice the part of the stage he was measured drawing on (8.5% of the stage's pixels), and each film's canvases cover only the part it draws on (`FILM_CROP`, about 1.5 times its measured reach; 4–15% of the stage): the film lays him out from the whole stage and draws on that part (ray-core's `stageCrop`), on the same pixels. His pixel ratio is the device's times `_scale`, at most 2. A film he's done with frees its canvases, its engine layers and its WebGL context at once, not at the next garbage collection.
- **His floor** is the top of what he sits on. The stage is cut there only while something should go behind it (the hop down, a coin falling past), so a prop he holds out over the box's edge stays whole.
- **The coin flip** is made from his rest; the pose he's really in is carried in as a gap that dies away on a critically damped spring as he squashes, and the gap from the flick's pose dies away the same way as his idle takes him back. Simulating it on the click cost 11–26 ms, one to three dropped frames at 120 Hz.
- **The nightcap is the sleep idle's:** it goes on as the sleep cycle starts and he wears it while Sleep is his idle, asleep or dozing, and in an answer's films meanwhile. As another idle starts, it comes off, on him and in that idle's film.
- **One thing at a time:** hidden; offline, which wins over everything else (the mic goes at once; an answer's film plays its exit first); an answer's state; the outcome, once the answer's states are over and he's back on his seat; the mic; watching what's typed; his idle. Each state has its own entry and exit and turns back mid-way from where he is. From an idle film, offline, the mic and an outcome take him with a send's quick hand-over, as flow 10.5 does.
- **An outcome set again while one plays, plays next:** each time `outcome` is set is counted, and the one playing is over at its end only if it wasn't set again meanwhile, so "Play again" mid-Success plays it again and the error set mid-Success cuts it short and plays. A new director (his box back, reduced motion changed) doesn't play an outcome that has already had its turn.
- **The page's audio rests till a Ray listens:** it's made ahead (a page's first audio context is slow to make, 124 ms with a CPU 4x slower) but suspended unless one is listening, resumed as the mic plays (at once in a gesture, for browsers that resume audio only then) and suspended again when no Ray listens. One audio context serves every Ray on the page.
- **A film let go of is handed to the next Ray** (`filmPool.ts`). A button's Ray is made on each hover, and his film with him: its script, its first pass (51 ms at 4x CPU for Searching) and its WebGL lens. A film a Ray lets go of is parked (asleep, out of the page) for 1.5 s, and the next Ray wanting it takes it, ready. One of each film and two in all are parked, never one that failed a frame or whose lens was lost, a lensed one only while the page holds 3 lenses at most. A parked film makes no WebGL context and isn't put to sleep again by the Ray that let it go, and every parked film is let go as the tab is hidden or the page goes. A film's messages carry a turn both ways, so nothing it said for the last Ray reaches the next. A 16-row button sweep made 12 WebGL contexts instead of 19.
- **On a GPU that draws on the CPU, his films get no WebGL.** Optimise without compromising the look, with fallbacks only where the hardware really can't keep up. A software renderer (RazorSense's list, `RzpGlass/gpuPatterns.ts`) is found on the first WebGL context a film asks for, asked with `failIfMajorPerformanceCaveat`. Searching then plays with its ring and 2D frame and no lens, and the lens's program is never built on the CPU (276–426 ms long tasks on SwiftShader). His 2D drawing keeps animating: the answer row at 35–40 fps on SwiftShader with no long tasks. A WebGL context refused later (repeated losses, the GPU process gone to software) is no lens, and nothing null is kept.
- **The new states' films** are Ray Studio's: `droop` (offline is its malfunction, `outcome="error"` its sad one-shot, red as he shakes) and `mic`, loaded only when first needed. The mic film's own microphone path is left out of the export: the director feeds it the level from `voiceStream` (one analyser read into one buffer a frame, sent only when it changes). **Success** has no film: it's canon Success on his own Ray, so the same engine draws it, played as flow 10.5's (peak 1.40 widths), its confetti at 43.3 Ray px a piece.
- **The hops are each Ray's own entry and exit, timed as flow 10.5 has them.** The chat input's Ray drops off as the question goes, and comes back up at 1.2x; with an outcome waiting, his hop ends as he lands and the outcome starts there. The answer row's Ray jumps quicker both ways, at 1.7x: up out of his row, his first film settling from that pose over 320 ms; and, as the answer's done and he's hidden, down from the moment his film's exit is cut, 20 ms after its prop is put away.
- **Nothing heavy loads up front:** the director, his own Ray, the engine and canon load with his first render (`import()`), so an app that imports Blade's components without rendering him never downloads them; his box is laid out meanwhile from `rayBox.ts`, which a test keeps equal to the engine's sizes. Films load when first used. A film he's done with is freed, so at most his idle's film and the answer's now and next are loaded.

## Accessibility

- Decorative by default (`aria-hidden`). With `accessibilityLabel`, his box has one status region (a polite live region) whose text is the label while he's visible: it's there for as long as he has a label, so each change of it ("Searching…", then "Done") is announced. A role that appears or changes, or a changed `aria-label`, usually isn't. His picture is hidden from assistive tech.
- The region appears empty (on mount, when his box comes back, when he's given a label) and gets the label 100 ms later. Screen readers announce a live region's text as it changes, not the text it has as it appears, and only once the region is in their accessibility tree: filled in the same task, VoiceOver on Chrome says nothing for a Ray that mounts already searching. Two animation frames were enough there; 100 ms leaves room for slower screen readers. On the server it renders empty.
- The coin flip is a pointer delight with no keyboard equivalent, since it carries no information.
- `prefers-reduced-motion`: one still frame, no animation: at rest, or the state's own still (offline, error, the mic: drawn by its film; Success: his dance, happy eyes). An outcome's still stays about as long as it would play. Turned on or off while he's up, he follows it (a new director takes over, still or moving).
- `isOffline` and `outcome` aren't announced by Ray (he's decorative unless labelled): the page says what happened in text too.

## Platform

Web only. `Ray.native.tsx` throws "not yet implemented": his engine and films draw on web canvases. `voiceStream` and `watchedInputRef` are web-only types.

## Open questions

- **Bundle size** (gzipped, esbuild with code splitting). Importing Blade's components loads only his component (8.9 KB, mostly code every component shares). His first render loads about 61 KB (director, player, engine, canon, tunes). Each film loads only when first needed: 4.0–16.0 KB (droop 16.0, mic 8.6), plus shared film code (wardrobe 14.0, flip 5.7, nightcap 3.4) with the first film that uses it.
- **A click mid-sip or mid-cash-run** costs one or two frames at the click: those films re-plan their bit then (a re-simulation). Moving the engine's physics to a worker would remove it.
- **`size` tokens.** Two sizes match today's dashboard (48) and sidekick (38). Investigate's 49.5px button isn't covered.
- **Not in v1:**
  - the wardrobe
  - the "Thinking (drop)" film
  - droop's other looks (offline asleep, the old Error's darting eyes): offline is the malfunction only
- **Success in dark** is the same motion on the dark ground, in his own dark look.
- **`idle="rotate"` stores a counter** in `localStorage` (`blade-ray-idle`) to step the cycle per page load. Without storage, it starts at a random idle.

## RayLoader

The Ray loader (secondary): Ray Studio's Dash film, in place of the ripple loader on the screens that use it.

- **A component of its own, `RayLoader`, not a prop on Ray.** Ray is a character on a surface: his box is his rest footprint, his director hands him between his own Ray and his films at rest, and his states come and go. The loader is a one-off path across a box of its own (he leaves through the floor), with nothing to hand him back to, and it should read the same as RazorSenseLoader. So it's its own small director (`RayLoaderMount`) running just the Dash film through the same film host and engine, and its props mirror RazorSenseLoader's: `isLoading` (true: he charges, dashes and holds the dash; false: the finish, then `onComplete`), `onComplete` (once), `accessibilityLabel` (a progress bar, as Spinner), `width` / `height`, plus Ray's `size` for his width.
- **Its story is inside Ray's,** "Ray Loader (Secondary)" after States in `Components/Ray`, with its props on Ray's Docs page: it's one more of Ray's pieces, as his idles and states are. The component stays its own, as RazorSenseLoader is (whose story is inside RazorSense); its status entry links to `Components/Ray`.
- **Once per mount**, as RazorSenseLoader: after `onComplete` it stays done and renders nothing (its box goes with him, so the page's content takes its place without a gap); a new `key` shows it again. Stopped mid-way (unmounted), a new one starts from his start. `isLoading` false before he has started (his film still loading): `onComplete` at once.
- **`onComplete` means the page is ready, never while it's still loading.** His film given up on (8 s), failing to load, or his director's chunk failing leave his still in the box (below), and `onComplete` waits for `isLoading` to turn `false`. Finished out of sight (scrolled away, a hidden container: nothing draws his finish) it's called at once, and a finish that never says it's done is let go after 5 s, so a page never waits on him.
- **Like Ray's films:** loaded only when a loader mounts, in steps (no long first task); its first frame drawn unseen before he starts; nothing drawn off-screen; light and dark.
- **His still while his film loads,** so the box isn't empty while about 70 KB comes in (the first seconds of a slow connection). Ray Studio's `dash_still.py` renders what the film draws as he starts, light and dark at 48 and 38 px (2x WebP, 1.1–1.7 KB each, 5.6 KB in all), into `engine/dashStill.ts`. It's in RayLoader's own import, so it's there from the first render, a server render's too. It sits where the film's first frame lands (a share of the box's width and height plus a few px, measured by the same script), goes as his film first shows him, and stays as a still loader till the page is ready if his film never comes. A box under about two of his widths tall draws him smaller in the film; the still stays his size.
- **Reduced motion is a still, with nothing of the film downloaded.** The film's own reduced-motion frame (mid-dash, the wind frozen) is rendered by `dash_still.py` too, into `engine/dashStillReduced.ts` (2x WebP, 3–4.5 KB each), a module of its own that only a page with reduced motion loads, in place of the director, the engine and the film (about 70 KB). The start's still shows till it's in. Ray in it is the same in any box; the wind isn't quite (the film's flies across 30% of the box's width), so it's the wind of a 720 px box, the loader's stories' width. `onComplete` comes as soon as the page is ready, as there's no finish to play.
- **His canvases are his size, not the box's.** The engine's layers are as big as the canvas he's drawn on, so a stage the size of a full-width box would blur his glow and redraw his layers across all of it every frame. The Dash film draws him on a canvas of his own, 2.6 x 2 of his widths round his floor point (over a whole run he draws at most 0.9 of them above it, 0.86 to a side), and the wind on one covering only where it flies (`windSpan` of the width round the dash's place, the band round his middle). Both move with him by a CSS transform on whole device px, so frame for frame it's the same picture. A full-width loader (1312 x 192, 2x): canvases 11.5 MB → 1.0 MB; on a software renderer (SwiftShader) the dash goes from 25 to 34 fps.
- **One frame loop with Ray's:** the loader draws in the page's one loop (`rayFrames`), at its pace (`rayPace`), not a `requestAnimationFrame` loop of its own, and draws nothing till its film is ready (its 8 s give-up is a timer). Its box's size comes from the resize observer's entry, with no layout read.
- **Bundle size** (gzipped, esbuild with code splitting): with the import, 14.5 KB (the four stills are 5.9 of it); with its first render, its director 4.1 KB, the engine (36.0) and the dash film (8.0), nothing of Ray's own director.
