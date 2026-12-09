## Component Name

Ray

## Description

Ray is Razorpay's AI mascot, an animated character drawn on a canvas. On a chat input he idles, watches the caret while the user types (and nudges when typing stops), looks at the pointer and flips a coin when clicked; he hops off the input while an answer is being worked on. A second Ray in the answer's row plays the answer's states (`reading`, `thinking`, `searching`, `calling`, `writing`, `working`) and hands over between them mid-move. He also shows how an answer ended (`outcome`: `success` or `error`, played once), when the app is offline (`isOffline`) and when it's listening to the user's voice (`isListening`, with the page's own `voiceStream`). He can wear Ray Studio's wardrobe (`wear`: hair, eyewear and an outfit). Use it for AI assistant surfaces such as chat inputs and answer rows.

## Important Constraints

- `Ray` is **web only**; on React Native it throws "not yet implemented".
- His box is his rest footprint (48 × 39.8px or 38 × 31.51px) and never changes size, but what he does draws outside it (props, a coin in the air, the hop). Don't put him inside a parent that clips its overflow. In a scrolling parent he adds at most one of his widths of scroll room to the right of his box and three quarters of one below it.
- `watchedInputRef` must point at the actual `<input>` or `<textarea>` he watches (Blade's `ChatInput` forwards its textarea).
- He never opens the microphone. For `isListening`, the page gets the stream from `getUserMedia` for its own voice input and passes it as `voiceStream`; he only reads its level.
- One thing at a time: `isOffline` wins over everything else (the mic goes at once); `outcome` waits for an answer's `state` to go back to `idle` and for him to be back on his surface.
- `wear` is drawn through his idles, an answer's states, the landing dash, the coin flip, the hops, Success and the reduced-motion still. Offline, the error and the mic have no wardrobe yet: he's shown without it there. Its code (about 14 KB gzipped) loads only for a Ray given something to wear, and a dressed Ray waits for it (up to 3 s) before he first appears.

## TypeScript Types

The following types represent the props that the Ray component accepts.

```typescript
/**
 * What Ray is doing. `idle` is his own idle (see `idle`); the rest are the states he plays while an answer is being
 * worked on, each one his Ray Studio film: `searching` (the magnifying glass), `thinking` (the same magnifying glass, for
 * an answer whose steps are named thinking), `reading` (the box with the papers coming out), `calling` (a tool or MCP call:
 * the headset), `writing` (writing a plan) and `working` (the laptop). Moving from one of these to the next hands him over
 * mid-move. A Ray that appears in one of them (an answer's row) comes up out of his surface first.
 */
type RayState = 'idle' | 'searching' | 'thinking' | 'reading' | 'calling' | 'writing' | 'working';

/**
 * His idle. `rotate` takes the next one of the cycle (coffee, look, cash, reading, sleep) on each page load, as the dashboard does.
 * `rest` keeps him at rest (breathing, blinking, the hover look): for a Ray between an answer's states, like the answer's row.
 * `time-of-day` picks one by the viewer's clock as each Ray appears: the nightcap (Sleep) only at night, 9pm–6am, and likeliest
 * then (half the time), never Coffee then; Coffee likeliest 7–10am (half the time); evenly otherwise, and not the last Ray's
 * idle again unless it's the hour's favourite. While he's up the clock's checked again every half minute: an idle the hour has
 * since ruled out (Coffee at 9pm, the nightcap at 6am) gives way to another. He wears the nightcap only while Sleep is his idle
 * (asleep or dozing, and through an answer meanwhile): the idle after it starts without it.
 */
type RayIdle = 'rotate' | 'rest' | 'coffee' | 'look' | 'cash' | 'reading' | 'sleep' | 'time-of-day';

type RaySize = 'small' | 'medium';

/** How an answer ended (`outcome`): his success, or his error (sad). */
type RayOutcome = 'success' | 'error';

/** His hair (`wear`), by its name in Ray Studio's wardrobe: `cap` is a cap with a smiley pin on it. */
type RayHair = 'none' | 'spiky' | 'curly' | 'cap' | 'cloud' | 'slick';

/** His eyewear (`wear`), by its name in Ray Studio's wardrobe: `sunglasses` and `ovals` shimmer as he moves. */
type RayEyewear = 'none' | 'sunglasses' | 'ovals' | 'pixel' | 'classic';

/** His outfit (`wear`), by its name in Ray Studio's wardrobe: `cape` and `grey` (a hoodie) go up behind him too. */
type RayOutfit = 'none' | 'aloha' | 'black' | 'cape' | 'grey';

/** What he wears (`wear`): each item `'none'` (nothing there) when it isn't given. */
type RayWear = {
  hair?: RayHair;
  eyewear?: RayEyewear;
  outfit?: RayOutfit;
};

type RayProps = {
  /**
   * How he arrives when he first appears. `dash`: the dashboard's landing: he dashes in along the surface from its left (from 200px
   * inside the input's left edge when `watchedInputRef` is given), loads up, brakes, hops into place and starts his idle. It plays once, on
   * mount; typing, the hop or an answer cuts it short. It's skipped when he starts hidden, with reduced motion, and when his idle is
   * Sleep (he's found asleep).
   *
   * @default 'none'
   */
  entrance?: 'none' | 'dash';
  /**
   * What Ray is doing.
   *
   * @default 'idle'
   */
  state?: RayState;
  /**
   * Which idle he plays while `state` is `idle`. A named idle renders the same every time; `rotate` and `time-of-day` choose
   * for him (per page load, or by the clock) and remember the last pick in `localStorage` (`blade-ray-idle`,
   * `blade-ray-idle-time`), so they're opt-in.
   *
   * @default 'look'
   */
  idle?: RayIdle;
  /**
   * His box, the room he takes in your layout: `small` is 38 × 31.51px (a side panel), `medium` is 48 × 39.8px (the dashboard and
   * chat). It's his rest footprint and stays that size whatever he does; what he does around it draws outside it.
   *
   * @default 'medium'
   */
  size?: RaySize;
  /**
   * Ray sits on a surface (a chat input, a card). Set to `false`, he hops up and drops behind it; `true` again, he comes
   * back up out of it and lands. His own box keeps its size either way, so the layout never moves (unless
   * `shouldUnmountWhenHidden` is set).
   *
   * @default true
   */
  isVisible?: boolean;
  /**
   * By default, with `isVisible={false}` his box stays (empty) so the layout never moves. When this is set, his box is removed
   * as well once he has hopped off (whatever he was playing finishes first), so the row he sat in closes up. With
   * `isVisible` back, his box comes back and he comes up out of the surface again.
   *
   * **Warn:** the layout shifts when his box is removed, so check the container it's in.
   *
   * @default false
   */
  shouldUnmountWhenHidden?: boolean;
  /**
   * The text field he watches (not an input of his own): an `<input>` or a `<textarea>` (the ref Blade's ChatInput, TextArea
   * or TextInput forwards works as it is, and so does a `useRef<HTMLTextAreaElement>(null)` under React 18's or 19's types).
   * While it has text and focus he leans out towards the caret and follows it with his body and eyes; when it's cleared or
   * loses focus he goes back to his idle.
   */
  watchedInputRef?: React.RefObject<HTMLElement | null>;
  /**
   * Whether he reacts to the pointer: he looks at it wherever it is on the page, and a click on him flips a coin (click
   * again while it's up for another). It's a delight with nothing for the app to do, so it has no handler and no keyboard
   * equivalent; turn it off where he only shows what's happening (an answer's row).
   *
   * @default true
   */
  shouldReactToPointer?: boolean;
  /**
   * When provided, Ray has a `status` region (a polite live region) whose text is this label while he's visible (empty with
   * `isVisible={false}`), so each change of it is announced ("Searching your settlements…", then "Done"); his picture itself is
   * hidden from assistive tech. Leave it unset when he is decorative (the surrounding UI already says what's happening), so
   * screen readers skip him.
   */
  accessibilityLabel?: string;
  /**
   * While `true`, he's offline: he goes grey, his eyes twitch and every few seconds he glitches. Back to `false`, he jumps back
   * online (his colour floods back) and goes on with his idle. It wins over everything else he's doing: an answer's states, the
   * mic, typing.
   *
   * @default false
   */
  isOffline?: boolean;
  /**
   * While `true`, he's listening: a mic whips out round his side and he holds it out, nodding along while you talk. Back to
   * `false`, the mic whips back in. Its level comes from `voiceStream`; without one he still holds the mic out, he just doesn't
   * react to talking.
   *
   * @default false
   */
  isListening?: boolean;
  /**
   * The voice he listens to while `isListening`: the `MediaStream` your page got from `getUserMedia` for its own voice input.
   * He only reads its level, once a frame; he never opens the mic himself and never records.
   */
  voiceStream?: MediaStream;
  /**
   * How the answer ended, played once when it's set: `success`, a jump with confetti and a little dance; `error`, a sigh and a
   * slow shake of his eyes. It waits for an answer's states to end, and for him to be back on his surface (`isVisible`), so set
   * it as the answer finishes; clear it (`undefined`) with the next question. Set it again after clearing it to play it again
   * (set while one is playing, it plays next).
   */
  outcome?: RayOutcome;
  /**
   * What he wears: Ray Studio's wardrobe of hair, eyewear and outfits, drawn on him as he moves (the hair swings on its springs).
   * He wears it through the landing dash, his idles, his answer's states, the coin flip, the hops and Success, and in his still
   * with reduced motion. His offline, error and listening states have no wardrobe yet: he's shown without it there. Its code
   * (about 14 KB gzipped) loads only for a Ray given something to wear, once for the page; a dressed Ray waits for it before he
   * first appears, so he never appears without it. Change it while he's up and he changes at once; `'none'` (or no `wear`) takes
   * it off.
   *
   * @default undefined (nothing: every item 'none')
   */
  wear?: RayWear;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;
```

## Usage Guidelines

**Do**

- Sit the Ray on the chat input's top edge, near its right end (absolutely positioned above it), and pass the input as `watchedInputRef` so he watches what's typed.
- Set `isVisible={false}` on the input's Ray while an answer is being worked on, and show a second Ray in the answer's row with `state` stepping through the answer's steps (`reading`, `thinking`, `searching`, `calling`, `writing`, `working`).
- Give the answer row's Ray `idle="rest"` and `shouldReactToPointer={false}`, so he rests between states and when the answer is done.
- Add `shouldUnmountWhenHidden` to the answer row's Ray when the row should close up after he drops out (his box is removed once he's hopped off).
- Use `entrance="dash"` only on the Ray that's on screen as the page lands (the chat input's).
- Use `idle="rotate"` or `idle="time-of-day"` on the dashboard's chat input to vary his idle across visits; leave a named idle where he should look the same every time (tests, docs, screenshots).
- Use `size="small"` in side panels and `size="medium"` on the dashboard and full-page chat.
- Leave `accessibilityLabel` unset when the surrounding UI already says what's happening; set it only when Ray carries meaning on his own.
- Set `outcome` on the chat input's Ray as the answer finishes (with `isVisible` back to `true`): he comes back up and plays it on his seat. Clear it (`undefined`) when the next question is sent.
- Drive `isOffline`, `isListening` and `voiceStream` from the page's own state (its online status, its voice input), the same values any other AI surface on the page shows.
- Give `wear` only to a Ray that should be dressed (a user's own Ray, a campaign), and the same `wear` to the chat input's Ray and the answer row's, so he looks the same in both. A Ray without it never downloads the wardrobe.

**Don't**

- Don't render him inside a container with `overflow: hidden`; give him room above and around his box instead.
- Don't set `entrance="dash"` on an answer row's Ray; it's for the landing only.
- Don't drive `state` on the chat input's Ray; hide it with `isVisible={false}` and use a separate Ray in the answer's row.
- Don't use Ray as a loading spinner for non-AI work; use `Spinner` or `ProgressBar`.
- Don't use `outcome` for progress or for errors unrelated to the answer (a form's validation); it's how an AI answer ended.
- Don't rely on `isOffline` or `outcome` alone to tell the user what happened; say it in text too (Ray is decorative unless `accessibilityLabel` is set).

## Example

### Chat Input With Ray

Ray sits on the chat input: he dashes in on landing, idles by the time of day, watches the caret while the user types and hops off while the question is being answered.

```jsx
import React, { useRef, useState } from 'react';
import { Box, ChatInput, Ray } from '@razorpay/blade/components';

const ChatInputWithRay = () => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [isAnswering, setIsAnswering] = useState(false);

  return (
    <Box position="relative" width="100%" maxWidth="720px" marginTop="spacing.11">
      <Box position="absolute" bottom="100%" right="spacing.10" zIndex={2}>
        <Ray entrance="dash" idle="time-of-day" watchedInputRef={inputRef} isVisible={!isAnswering} />
      </Box>
      <Box position="relative" zIndex={1}>
        <ChatInput
          ref={inputRef}
          value={value}
          onChange={({ value: next }) => setValue(next ?? '')}
          onSubmit={() => {
            setValue('');
            setIsAnswering(true);
            setTimeout(() => setIsAnswering(false), 8000);
          }}
          placeholder="Ask Ray anything…"
        />
      </Box>
    </Box>
  );
};

export default ChatInputWithRay;
```

### Outcome, Offline and Listening

The chat input's Ray shows how the answer ended once he's back on the input, goes offline with the app, and holds a mic while the page listens to the user's voice. The page owns the microphone and hands its stream to Ray.

```jsx
import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, ChatInput, Ray } from '@razorpay/blade/components';

const ChatInputWithRayStates = () => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [isAnswering, setIsAnswering] = useState(false);
  const [outcome, setOutcome] = useState<'success' | 'error' | undefined>(undefined);
  // (read in the browser only: there's no navigator in a server render)
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  const [voiceStream, setVoiceStream] = useState<MediaStream | undefined>(undefined);

  useEffect(() => {
    const update = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const toggleVoice = async () => {
    if (voiceStream) {
      voiceStream.getTracks().forEach((track) => track.stop());
      setVoiceStream(undefined);
      return;
    }
    // the page's own voice input: Ray only reads its level
    setVoiceStream(await navigator.mediaDevices.getUserMedia({ audio: true }));
  };

  return (
    <Box position="relative" width="100%" maxWidth="720px" marginTop="spacing.11">
      <Box position="absolute" bottom="100%" right="spacing.10" zIndex={2}>
        <Ray
          idle="rotate"
          watchedInputRef={inputRef}
          isVisible={!isAnswering}
          outcome={outcome}
          isOffline={isOffline}
          isListening={Boolean(voiceStream)}
          voiceStream={voiceStream}
        />
      </Box>
      <Box position="relative" zIndex={1} display="flex" gap="spacing.3" alignItems="flex-end">
        <ChatInput
          ref={inputRef}
          value={value}
          onChange={({ value: next }) => setValue(next ?? '')}
          onSubmit={() => {
            setValue('');
            setOutcome(undefined); // the next question clears the last one's
            setIsAnswering(true);
            setTimeout(() => {
              setIsAnswering(false); // he comes back up onto the input
              setOutcome('success'); // and plays it on his seat
            }, 8000);
          }}
          placeholder="Ask Ray anything…"
        />
        <Button variant="tertiary" onClick={toggleVoice}>
          {voiceStream ? 'Stop voice' : 'Voice'}
        </Button>
      </Box>
    </Box>
  );
};

export default ChatInputWithRayStates;
```

### Answer Row States

A second Ray in the answer's row plays the answer's states as it's worked on, rests when it's done, and drops out of the row with `isVisible={false}`.

```jsx
import React, { useEffect, useState } from 'react';
import type { RayState } from '@razorpay/blade/components';
import { Box, Ray, Text } from '@razorpay/blade/components';

const LABELS: Record<RayState, string> = {
  idle: 'Done',
  thinking: 'Thinking…',
  reading: 'Reading your statements…',
  searching: 'Searching your settlements…',
  calling: 'Fetching your settlements…',
  writing: 'Writing a plan…',
  working: 'Putting things together',
};

const STEPS: RayState[] = ['searching', 'calling', 'writing', 'working', 'idle'];

const AnswerRow = () => {
  const [step, setStep] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    if (step < STEPS.length - 1) {
      const timer = setTimeout(() => setStep((s) => s + 1), 3000);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setIsDone(true), 2000);
    return () => clearTimeout(timer);
  }, [step]);

  const state = STEPS[step];

  return (
    <Box display="flex" alignItems="flex-end" gap="spacing.4" marginTop="spacing.8">
      <Ray
        state={state}
        idle="rest"
        isVisible={!isDone}
        shouldUnmountWhenHidden
        shouldReactToPointer={false}
      />
      {/* the step in text next to him: it says what's happening, so Ray needs no accessibilityLabel here */}
      <Text size="small" color="surface.text.gray.muted">
        {LABELS[state]}
      </Text>
    </Box>
  );
};

export default AnswerRow;
```

### Side Panel Ray

A smaller Ray for a side panel, with a fixed idle and no pointer reactions.

```jsx
import React from 'react';
import { Box, Ray, Text } from '@razorpay/blade/components';

const SidePanelRay = () => {
  return (
    <Box display="flex" alignItems="flex-end" gap="spacing.3" paddingTop="spacing.8">
      <Ray size="small" idle="look" shouldReactToPointer={false} testID="side-panel-ray" />
      <Text size="small">Ray is here to help</Text>
    </Box>
  );
};

export default SidePanelRay;
```

### Wardrobe

Ray dressed from the user's own choice (hair, eyewear, an outfit), the same on the chat input and in the answer's row. Change it while he's up and he changes at once; `'none'` takes an item off.

```jsx
import React from 'react';
import { Box, ChatInput, Ray } from '@razorpay/blade/components';

const DressedRay = ({ hair = 'spiky', eyewear = 'sunglasses', outfit = 'none' }) => {
  const inputRef = React.useRef(null);
  const wear = { hair, eyewear, outfit };
  return (
    <Box position="relative" width="100%" maxWidth="720px" marginTop="spacing.11">
      <Box position="absolute" bottom="100%" right="spacing.10" zIndex={2}>
        <Ray idle="look" watchedInputRef={inputRef} wear={wear} testID="dressed-ray" />
      </Box>
      <ChatInput ref={inputRef} placeholder="Ask Ray anything…" />
    </Box>
  );
};

export default DressedRay;
```
