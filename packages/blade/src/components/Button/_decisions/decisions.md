# Button Decisions <!-- omit in toc -->

- [Design](#design)
- [Internal BaseButton Component](#internal-basebutton-component)
  - [BaseButton API](#basebutton-api)
- [Button Component](#button-component)
  - [Button API](#button-api)
- [Hover Effects (`hoverEffect`)](#hover-effects-hovereffect)
- [Component Breakdown](#component-breakdown)
- [Open Questions](#open-questions)

## Design

[Figma Link](https://www.figma.com/file/jubmQL9Z8V7881ayUD95ps/Blade---Payment-Light?node-id=5200%3A0) to all variants of the Button component

## Internal BaseButton Component

Internal component that exposes certain extra props to enable creation of Component Level Action Buttons like `positive`, `negative`, `neutral`

### BaseButton API

| Prop         | Type                                                      | Required | Default   | Description                                                                                                                                                                                                                                                                                                                                      |
| ------------ | --------------------------------------------------------- | -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| variant      | `primary`, `secondary`, `tertiary`                        | No       | `primary` | - The variant of the button to be rendered.                                                                                                                                                                                                                                                                                                      |
| intent       | `positive`,`negative`, `notice`, `information`, `neutral` | No       | undefined | The intent of the button to be rendered.<br><br> Note: <br> - We will use this to set the intent for internal Blade components that have positive, negative, notice, info, or neutral buttons like an Alert component<br> - All the variants of the button will not be using any intent since it would only be required for internal components. |
| contrast     | `low`, `high`                                             | No       | `low`     | The contrast of the button to be rendered.<br><br> Note: We need this for internal Blade components since a `positive` intent could have a `high` as well as a `low` contrast button                                                                                                                                                             |
| size         | `large`, `medium`, `small`, `xsmall`                      | No       | `medium`  | The size of the button to be rendered.                                                                                                                                                                                                                                                                                                           |
| children     | `string`                                                  | No       | undefined | The text to be rendered within the button.                                                                                                                                                                                                                                                                                                       |
| icon         | `Icon`                                                    | No       | undefined | The Blade `Icon` component to be rendered within the button.                                                                                                                                                                                                                                                                                     |
| iconPosition | `left`, `right`                                           | No       | `right`   | The position of the rendered icon.                                                                                                                                                                                                                                                                                                               |
| isDisabled   | `boolean`                                                 | No       | `false`   | Control whether the button is disabled or not.                                                                                                                                                                                                                                                                                                   |
| isFullWidth  | `boolean`                                                 | No       | `false`   | Allows the button to take up the full width of its parent.                                                                                                                                                                                                                                                                                       |
| onClick      | `(event: SyntheticEvent) => void`                         | No       | undefined | The function to be called when the button is clicked. `onClick` will receive `SyntheticEvent` as a callback.                                                                                                                                                                                                                                     |
| type         | `button`, `submit`, `reset`                               | No       | `button`  | Specifies the type of button to be rendered.<br><br> Note: This prop will be ignored for React Native                                                                                                                                                                                                                                            |

## Button Component

This will be the Button component that is exposed to our consumers and will be a wrapper on top of `BaseButton` component

### Button API

| Prop         | Type                                 | Required | Default   | Description                                                                                                  |
| ------------ | ------------------------------------ | -------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| variant      | `primary`, `secondary`, `tertiary`   | No       | `primary` | - The variant of the button to be rendered.                                                                  |
| size         | `large`, `medium`, `small`, `xsmall` | No       | `medium`  | The size of the button to be rendered.                                                                       |
| children     | `string`                             | No       | undefined | The text to be rendered within the button.                                                                   |
| icon         | `Icon`                               | No       | undefined | The Blade `Icon` component to be rendered within the button.                                                 |
| iconPosition | `left`, `right`                      | No       | `right`   | The position of the rendered icon.                                                                           |
| isDisabled   | `boolean`                            | No       | `false`   | Control whether the button is disabled or not.                                                               |
| isFullWidth  | `boolean`                            | No       | `false`   | Allows the button to take up the full width of its parent.                                                   |
| onClick      | `(event: SyntheticEvent) => void`    | No       | undefined | The function to be called when the button is clicked. `onClick` will receive `SyntheticEvent` as a callback. |
| type         | `button`, `submit`, `reset`          | No       | `button`  | Specifies the type of button to be rendered.<br><br> Note: This prop will be ignored for React Native        |

- **Why are we not exposing `contrast` prop for the `Button` Component?**
  The Button component will only have a `variant` prop that would allow you to choose the kind of button you want. `contrast` is only required when we are using it along with `intent` for _internal_ Blade components like an `Alert` that could have a `low` as well as `high` contrast positive-intent button. Our assumption is that our products will not require a standalone low-contrast-positive-button (except a couple edge cases where we would encourage using custom buttons). We're doing this to ensure these different combinations of buttons don't get over-used within our products leading to breakage in the design language. But the fact that we have these capabilities built in the `BaseButton` itself would ensure that _we can_ expose these to our consumers when we see a massive demand for it.

## Hover Effects (`hoverEffect`)

- **One prop, one value per behaviour.** `hoverEffect="razorsense"` (the neutral primary button) or `hoverEffect="ray-<action>"` (a secondary button that widens for Ray), not separate switches: the hovers can never be combined, and a new Ray action is a new value.
- **Keyboard focus plays it as hovering does.** On `:focus-visible` it starts as the pointer coming onto the button does, and blur ends it as leaving does. A click's focus doesn't count (that hover is the pointer's: it ends as the pointer leaves), and hovered and focused at once is the one hover, on one canvas. Blade's focus ring stays visible on top of it.
- **The name is `hoverEffect`, though focus plays it too.** It says what it is, a visual effect on hover, not the input that starts it: keyboard focus is how a keyboard user gets that same effect, an equivalent of hovering, not a second behaviour. It was `aiHover` before it shipped; the PR review asked for a generic name, as `aiHover` didn't say what it does and wouldn't fit a later effect that isn't AI, which is now just a new value. Not `hoverInteraction`: in Blade, "interaction" names what triggers something (Menu's and Popover's `openInteraction: 'hover' | 'click'`). A generic name reads as if any Button can take it, so its docs say next to the name that it works only on the neutral primary (`razorsense`) and the default secondary (`ray-<action>`), and turns itself off elsewhere.
- **Few canvases at once.** A browser keeps only so many WebGL contexts on a page, so a hover's canvas is made only while the pointer is on or near its button, or it's focused from the keyboard (after 60 ms of focus, so holding Tab down a table makes none); at most 3 are held page-wide, the hovered or focused one first. Each held Ray also has his search film's own WebGL context, so a page's hover effects hold about 6–7 contexts at most, well under Chrome's 16. On a device that can't hover (a phone), nothing of it is probed or downloaded until a keyboard focuses a button or link on the page (a tap on a text field is `:focus-visible` too, so it doesn't count), or a mouse or pen moves (a desktop that says it can't hover); from then on it downloads as on a desktop (below), so in practice once a keyboard focuses its own button or a mouse comes near it, and it plays on its own button's keyboard focus.
- **Downloaded as the pointer comes near, not as the button mounts.** A hover's code (its layer, the shader engine and its comp, and for Ray his own code and film) is fetched once the pointer comes within 150 px of the button, comes onto it, or a keyboard focuses it. Fetched as the button mounted, a page with one paid about 56 KB (`razorsense`) or 150 KB (`ray-investigate`) gzipped on a first visit even when nobody went near it; now it pays about 1 KB for the watcher. Until the code is in, the button keeps its own hover, so a late first hover is the plain one, never a broken one, and every later hover on the page has it at once. Why 150 px: an aimed pointer move covers its last 150 px in about 100 ms, and on a fast connection the code arrives in that time, so the hover plays the moment the pointer reaches the button. Measured on a cold cache, the first hover comes about 0.2 s after the pointer on Fast 4G and about 0.85–1.2 s after it on Slow 4G. A larger distance buys little: covering Fast 4G would take about 500 px, nearly the whole move, which is close to downloading it for everyone who moves the mouse, and nothing short of loading with the page covers Slow 4G. A smaller one (the 96 px within which the canvas is made) leaves even less lead. The watcher runs before anything is loaded, so it's kept light: one shared passive `pointermove` listener for all these buttons, checked once a frame, only for buttons on screen (an IntersectionObserver whose entries give their boxes, so it reads no layout), and it goes once each button has fired.
- **Only the comp it draws.** Each hover's comps are a module each (`comps/`, generated by ray's `ds/make_blade_fresh.py`, as RazorSense 2.0's are): `razorsense` has four (light or dark, wide or square) and `ray-investigate` two (light or dark). A button downloads only the one it draws: with them in one module, each hover downloaded and parsed them all. Per hover, gzipped: `razorsense` 2.9 KB -> 2.2 KB, and 45.6 KB -> 11.4 KB of minified JSON parsed; `ray-investigate` 2.4 -> 2.3 KB, and 21.2 -> 10.6 KB parsed (light and dark compress well together, so the download saves less than the parsing). The loader that picks the comp as the pointer comes near (and the square check) is in the page's bundle, about 0.4 KB: fetched from the layer instead, the comp would wait a round trip for it (about 130 ms more on Fast 4G). A live light/dark switch downloads the other comp then, and the hover keeps drawing the one it has till it's in; if it can't download (offline), its stage is freed and the button keeps its own hover.
- **Disabled when Ray can't act.** When Ray is unavailable or the merchant is offline, disable the button (`isDisabled`); the hover effect doesn't play on a disabled button, nor on a loading one (`isLoading`). A button disabled or set loading mid-hover ends it at once, and Blade's own disabled or loading look shows. Blade doesn't disable a link Button (`href`), but its `isDisabled` still turns its hover effect off: an app that disables an AI action means it to stop inviting a hover, and the link keeps Blade's link rule otherwise.
- **It gives way rather than break.** With reduced motion, without a GPU drawing WebGL2, on a page already too slow, on touch, or where its rules don't hold (a ButtonGroup, a full-width button, and for Ray an icon-only button, one that can't widen, or a right-to-left layout, as his hover is laid out left to right), the button keeps its own hover and focus ring.

## Component Breakdown

<img src="./component-breakdown.png" width="300px"/>

## Open Questions

- ~Should we have `variant+contrast` props or `variant+action+contrast` props?~ We will go ahead with `variant+intent+contrast` props for now.
- ~What about small/large screen?~ This would be handled internally
- ~Component-level Actions look mostly like primary except Focus, what do we do?~ This was a Figma issue, it is intended to look exactly like the `primary` variant
- ~Should Plain/Link behave as `<a>` tag?~ We will have a `Link` variant but that would also be a `button`. We would have another `Link` component that will be an `<a>` tag. We do this to maintain the correct roles for button & link components.
- ~Should we expose a `type` prop for `button`, `reset`, `submit`?~ Yes, we should.
- ~Do we need `leadingIcon`/`leftIcon` `trailingIcon`/`rightIcon` props?~ Yes, we do. We'll control this with an `icon` & `iconPosition` prop.
- ~Should we call it onClick or onPress?~ We will call it onClick for more developer familiarity.
- Scope of A11y?
  - [WAI-ARI Button](https://www.w3.org/TR/wai-aria-practices-1.2/#button)
  - [WAI-ARI Link](https://www.w3.org/TR/wai-aria-practices-1.2/#link)
  - To be discussed further depending on [A11y RFC](https://github.com/razorpay/blade/pull/463) which is in progress
