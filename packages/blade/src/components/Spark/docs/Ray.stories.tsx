import type { StoryFn, Meta } from '@storybook/react-vite';
import { Source } from '@storybook/addon-docs/blocks';
import React, { useEffect, useRef, useState } from 'react';
import type { RayProps, RayState, RayIdle, RayOutcome } from '../Ray';
import { Ray, RaySidekickPull } from '../Ray';
import type { Cycle } from '../Ray/rayIdles';
import { idleAt, idleChances, IDLE_CYCLE } from '../Ray/rayIdles';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';
import { Box } from '~components/Box';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';
import { Button } from '~components/Button';
import { ChatInput } from '~components/ChatInput';
import { Heading, Text } from '~components/Typography';
import { ArrowUpIcon } from '~components/Icons';

// (not a live Sandbox: those run the published package, and Ray isn't in it yet)
const USAGE = `import { Box, ChatInput, Ray } from '@razorpay/blade/components';

function Chat({ isAnswering, step, isDone }) {
  const inputRef = React.useRef(null);
  return (
    <>
      {/* the answer's row: its states, at rest between them, dropping out when it's done (and the row closes up) */}
      <Ray state={step} idle="rest" isVisible={!isDone} shouldUnmountWhenHidden shouldReactToPointer={false} />

      {/* on the chat input: he sits above it, watches what's typed, hops off while it's answering */}
      <Box position="relative">
        <Box position="absolute" bottom="100%" right="spacing.10" zIndex={2}>
          <Ray idle="rotate" watchedInputRef={inputRef} isVisible={!isAnswering} />
        </Box>
        <ChatInput ref={inputRef} placeholder="Ask Ray anything…" />
      </Box>
    </>
  );
}`;

const Page = (): React.ReactElement => (
  <StoryPageWrapper
    componentName="Ray"
    componentDescription="Ray, Razorpay's AI mascot. On the chat input he idles, watches what's typed, looks at the pointer and flips a coin when clicked; when a question is sent he hops off, and a second Ray in the answer's row plays its states (reading, thinking, searching, calling, writing, working) until the answer is done."
    apiDecisionComponentName="Spark/Ray"
  >
    <Heading size="large">Usage</Heading>
    <Source code={USAGE} language="tsx" dark />
  </StoryPageWrapper>
);

export default {
  title: 'Components/Ray',
  component: Ray,
  tags: ['autodocs'],
  argTypes: {
    entrance: { control: 'radio', options: ['none', 'dash'] },
    state: {
      control: 'select',
      options: ['idle', 'searching', 'thinking', 'reading', 'calling', 'writing', 'working'],
    },
    idle: {
      control: 'select',
      options: ['rotate', 'rest', 'coffee', 'look', 'cash', 'reading', 'sleep', 'time-of-day'],
    },
    size: { control: 'radio', options: ['small', 'medium'] },
    watchedInputRef: { table: { disable: true } },
    // (private: Button's Ray hover sets them, #4101; not part of Ray's API)
    _lookY: { table: { disable: true } },
    _scale: { table: { disable: true } },
    _preloadState: { table: { disable: true } },
    ...getStyledPropsArgTypes(),
  },
  parameters: { docs: { page: Page } },
} as Meta<RayProps>;

/** Ray on the chat input's top edge, near its right end, as on the dashboard. He sits above it; what goes below his floor goes behind it. */
const OnChatInput = ({
  rayProps,
  onSubmit,
}: {
  rayProps: RayProps;
  onSubmit?: (value: string) => void;
}): React.ReactElement => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  return (
    <Box position="relative" width="100%" maxWidth="720px" marginTop="spacing.11">
      <Box position="absolute" bottom="100%" right="spacing.10" zIndex={2}>
        <Ray {...rayProps} watchedInputRef={inputRef} />
      </Box>
      <Box position="relative" zIndex={1}>
        <ChatInput
          ref={inputRef}
          value={value}
          onChange={({ value: v }) => setValue(v ?? '')}
          onSubmit={({ value: v }) => {
            onSubmit?.(v);
            setValue('');
          }}
          placeholder="Ask Ray anything…"
        />
      </Box>
    </Box>
  );
};

const NAMES: Record<Cycle, string> = {
  coffee: 'Coffee',
  look: 'Look around',
  cash: 'Cash',
  reading: 'Reading box',
  sleep: 'Nightcap',
};
const clock = (hour: number): string =>
  `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? 'am' : 'pm'}`;
const odds = (hour: number): string =>
  IDLE_CYCLE.map((i) => `${NAMES[i]} ${Math.round(idleChances(hour)[i] * 100)}%`).join(' · ');
const NOW = -1; // the `hour` control's "now": the real clock

/**
 * The Ray on the chat input: his idle, the typing look, the hover look, the coin flip, and the hop off (`isVisible={false}`, what
 * he does when a question is sent). The answer states aren't here: on the dashboard the Ray on the input hides while a
 * separate Ray in the answer's row plays them (see Answer row).
 *
 * `idle: time-of-day` picks his idle by the clock (the nightcap only and likeliest 9pm–6am, never Coffee then; Coffee likeliest
 * 7–10am). With it the `hour` control appears: Now is the real clock; another hour shows what he'd get then, by the same rules.
 */
const OnChatBoxTemplate: StoryFn<RayProps & { hour?: number }> = ({ hour = NOW, ...args }) => {
  const byClock = args.idle === 'time-of-day';
  const pretend = byClock && hour !== NOW;
  const [pick, setPick] = useState<{ hour: number; idle: Cycle } | null>(null);
  const current = pretend && pick?.hour === hour ? pick : null;
  if (pretend && !current) setPick({ hour, idle: idleAt(hour, Math.random, pick?.idle) }); // another hour: his pick for it
  const idle = pretend ? current?.idle ?? 'rest' : args.idle;
  return (
    <Box
      padding="spacing.10"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap="spacing.6"
    >
      <OnChatInput rayProps={{ ...args, idle }} />
      <Text size="small" color="surface.text.gray.muted">
        Type to see him watch the caret. Move the pointer anywhere: he looks at it. Click him for a
        coin flip (click again while it&apos;s up for another).
      </Text>
      {byClock ? (
        <Box display="flex" flexDirection="column" alignItems="center" gap="spacing.3">
          <Text size="small">
            {current
              ? `At ${clock(hour)} he got ${NAMES[current.idle]}. The odds then: ${odds(hour)}`
              : `By your clock (${clock(new Date().getHours())}): ${odds(new Date().getHours())}`}
          </Text>
          {current ? (
            <Button
              size="small"
              variant="secondary"
              onClick={() => setPick({ hour, idle: idleAt(hour, Math.random, current.idle) })}
            >
              Pick again
            </Button>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );
};

export const OnChatBox = OnChatBoxTemplate.bind({});
OnChatBox.storyName = 'On the chat box';
OnChatBox.args = {
  idle: 'rotate',
  size: 'medium',
  isVisible: true,
  shouldReactToPointer: true,
  hour: NOW,
};
OnChatBox.argTypes = {
  hour: {
    description: "Pretend it's this hour (for `idle: time-of-day`). Now uses the real clock.",
    options: [NOW, ...Array.from({ length: 24 }, (_, h) => h)],
    control: {
      type: 'select',
      labels: Object.fromEntries([
        [NOW, 'Now (your clock)'],
        ...Array.from({ length: 24 }, (_, h) => [h, clock(h)]),
      ]),
    },
    if: { arg: 'idle', eq: 'time-of-day' },
  },
};
OnChatBox.parameters = { controls: { exclude: ['state'] } };

/**
 * The landing: `entrance="dash"`. As he first appears he dashes in along the chat input from 200px inside its left edge, loads up,
 * brakes, hops into place and starts his idle. It plays once, when he mounts (Replay mounts him again); typing cuts it short.
 */
const LandingDashTemplate: StoryFn<typeof Ray> = (args) => {
  const [run, setRun] = useState(0);
  return (
    <Box
      padding="spacing.10"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap="spacing.6"
    >
      <OnChatInput key={run} rayProps={{ ...args, entrance: 'dash' }} />
      <Button size="small" variant="secondary" onClick={() => setRun((r) => r + 1)}>
        Replay
      </Button>
    </Box>
  );
};

export const LandingDash = LandingDashTemplate.bind({});
LandingDash.storyName = 'Landing dash';
LandingDash.args = { idle: 'look', size: 'medium' };
LandingDash.parameters = { controls: { include: ['idle', 'size'] } };

const LABELS: Record<RayState, string> = {
  idle: 'Done',
  searching: 'Searching your settlements…',
  thinking: 'Thinking…',
  reading: 'Reading your settlement reports…',
  calling: 'Fetching your settlements…',
  writing: 'Writing a plan…',
  working: 'Putting things together',
};

/**
 * The Ray in an answer's row: `state` steps through the answer (each step handing over mid-move); `idle` back means the
 * answer's done (the last state plays its exit and he rests there, `idle="rest"`); `isVisible={false}` drops him out of the row,
 * and with `shouldUnmountWhenHidden` his box goes too once he's out, so the label moves up into his place.
 */
const AnswerRowTemplate: StoryFn<typeof Ray> = (args) => (
  <Box padding="spacing.10" paddingTop="spacing.11">
    <Box display="flex" alignItems="flex-end" gap="spacing.4" marginTop="spacing.8">
      <Ray {...args} />
      <Text size="small" color="surface.text.gray.muted">
        {LABELS[args.state ?? 'idle']}
      </Text>
    </Box>
  </Box>
);

export const AnswerRow = AnswerRowTemplate.bind({});
AnswerRow.storyName = 'Answer row';
AnswerRow.args = {
  state: 'searching',
  idle: 'rest',
  isVisible: true,
  shouldUnmountWhenHidden: false,
  shouldReactToPointer: false,
};
AnswerRow.parameters = {
  controls: { include: ['state', 'isVisible', 'shouldUnmountWhenHidden'] },
};

/**
 * The dashboard's answer, as flow 10.5 plays it: asked, he hops off the chat input; the answer's Ray comes up out of its row and
 * plays Searching -> Calling -> Writing -> Working (each handing over mid-move). As it's done he drops out of the row as soon as
 * his laptop is put away, and the moment he's out of sight he comes back up onto the chat input and plays Success
 * (`outcome="success"`, cleared by the next question). Type a question and press Enter.
 */
const STEPS: [RayState, number][] = [
  ['searching', 3800],
  ['calling', 3200],
  ['writing', 1200],
  ['working', 3600],
];

// flow 10.5's timing (measured there): the answer's Ray comes up out of his row about half a second after the chat box's is out of
// sight (out at 467 ms); and as the answer's done he's out of sight about a second later (his laptop put away 600 ms into its exit,
// his exit cut there, then about 350 ms down at the answer row's 1.7x), when the chat box's comes back up at once
const ROW_IN_MS = 950;
const BACK_MS = 1000;

const DashboardFlowTemplate: StoryFn<typeof Ray> = () => {
  const [asking, setAsking] = useState(false);
  const [outcome, setOutcome] = useState<RayOutcome | undefined>(undefined);
  const [rowState, setRowState] = useState<RayState>('idle');
  const [rowHidden, setRowHidden] = useState(true);
  const [rowOn, setRowOn] = useState(false);
  const [question, setQuestion] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ask = (q: string): void => {
    if (asking || !q.trim()) return;
    timers.current.forEach(clearTimeout);
    setQuestion(q);
    setOutcome(undefined); // (the next question clears the last one's)
    setAsking(true); // he hops off the input
    const later = (ms: number, fn: () => void): void => {
      timers.current.push(setTimeout(fn, ms));
    };
    let at = ROW_IN_MS; // the answer's row comes in after the hop, and he comes up out of it
    later(at, () => {
      setRowState('searching');
      setRowHidden(false);
      setRowOn(true);
    });
    STEPS.forEach(([s, hold], i) => {
      if (i > 0) later(at, () => setRowState(s));
      at += hold + 250;
    });
    later(at, () => {
      setRowState('idle'); // done: his film's exit, cut once its prop is away,
      setRowHidden(true); // and he drops out of the row from there
    });
    later(at + BACK_MS, () => {
      setRowOn(false);
      setAsking(false); // the moment he's out of sight he comes back up onto the input,
      setOutcome('success'); // and plays Success on his seat
    });
  };

  return (
    <Box
      padding="spacing.10"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap="spacing.8"
    >
      <Box
        width="100%"
        maxWidth="720px"
        minHeight="160px"
        display="flex"
        flexDirection="column"
        gap="spacing.6"
      >
        {question ? (
          <Box
            alignSelf="flex-end"
            padding="spacing.4"
            borderRadius="medium"
            backgroundColor="surface.background.gray.moderate"
          >
            <Text>{question}</Text>
          </Box>
        ) : null}
        {rowOn ? (
          <Box display="flex" alignItems="flex-end" gap="spacing.4" marginTop="spacing.8">
            <Ray state={rowState} idle="rest" isVisible={!rowHidden} shouldReactToPointer={false} />
            <Text size="small" color="surface.text.gray.muted">
              {LABELS[rowState]}
            </Text>
          </Box>
        ) : null}
      </Box>
      <OnChatInput rayProps={{ idle: 'rotate', isVisible: !asking, outcome }} onSubmit={ask} />
    </Box>
  );
};

export const DashboardFlow = DashboardFlowTemplate.bind({});
DashboardFlow.storyName = 'Dashboard flow';
DashboardFlow.parameters = { controls: { disable: true } };

const IDLES: Exclude<RayIdle, 'rotate' | 'rest' | 'time-of-day'>[] = [
  'coffee',
  'look',
  'cash',
  'reading',
  'sleep',
];

/**
 * Every idle side by side. Each flips a coin when clicked: Look around and Cash at once; Reading box and Coffee first
 * finish what they're in the middle of (Coffee's sip and Cash's reload always play out first); Sleep wakes him first.
 */
const AllIdlesTemplate: StoryFn<typeof Ray> = () => (
  <Box padding="spacing.10" display="flex" flexWrap="wrap" gap="spacing.11" alignItems="flex-end">
    {IDLES.map((idle) => (
      <Box
        key={idle}
        width="220px"
        display="flex"
        flexDirection="column"
        alignItems="center"
        gap="spacing.4"
        paddingTop="spacing.10"
      >
        <Ray idle={idle} />
        <Text size="small" color="surface.text.gray.muted">
          {idle}
        </Text>
      </Box>
    ))}
  </Box>
);

export const AllIdles = AllIdlesTemplate.bind({});
AllIdles.storyName = 'All idles';
AllIdles.parameters = { controls: { disable: true } };

/**
 * A made-up voice for the mic: a quiet buzz shaped into syllables, phrases and pauses, as a MediaStream (what a page's own mic
 * would hand him). Nothing is played out loud, and no real mic is opened.
 */
const makeVoice = (): { stream: MediaStream; stop: () => void } | null => {
  const Context: typeof AudioContext | undefined =
    window.AudioContext ??
    ((window as unknown) as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const out = ctx.createMediaStreamDestination();
  const buzz = ctx.createOscillator();
  const gain = ctx.createGain();
  buzz.type = 'sawtooth';
  buzz.frequency.value = 140;
  gain.gain.value = 0;
  buzz.connect(gain).connect(out);
  buzz.start();
  let at = ctx.currentTime + 0.4;
  const plan = (): void => {
    // phrases of 4–9 syllables (120–260 ms each, 60–140 ms apart), a pause of 0.6–1.4 s between them, planned a few seconds ahead
    while (at < ctx.currentTime + 4) {
      const syllables = 4 + Math.floor(Math.random() * 6);
      for (let i = 0; i < syllables; i++) {
        const on = 0.12 + Math.random() * 0.14;
        gain.gain.setTargetAtTime(0.1 + Math.random() * 0.1, at, 0.02);
        buzz.frequency.setTargetAtTime(120 + Math.random() * 60, at, 0.05);
        gain.gain.setTargetAtTime(0, at + on, 0.03);
        at += on + 0.06 + Math.random() * 0.08;
      }
      at += 0.6 + Math.random() * 0.8;
    }
  };
  plan();
  const timer = window.setInterval(plan, 1000);
  return {
    stream: out.stream,
    stop: () => {
      window.clearInterval(timer);
      buzz.stop();
      ctx.close().catch(() => undefined);
    },
  };
};

/** An outcome that can be played again: cleared, then set again a moment later (Ray plays it each time it's set). */
const useReplay = (outcome: RayOutcome): [RayOutcome | undefined, () => void] => {
  const [value, setValue] = useState<RayOutcome | undefined>(outcome);
  const play = (): void => {
    setValue(undefined);
    window.setTimeout(() => setValue(outcome), 50);
  };
  return [value, play];
};

const StateColumn = ({
  name,
  children,
  control,
}: {
  name: string;
  children: React.ReactElement;
  control?: React.ReactElement;
}): React.ReactElement => (
  <Box
    width="200px"
    display="flex"
    flexDirection="column"
    alignItems="center"
    gap="spacing.4"
    paddingTop="spacing.11"
  >
    {children}
    <Text size="small" color="surface.text.gray.muted">
      {name}
    </Text>
    <Box minHeight="32px">{control}</Box>
  </Box>
);

const StatesRow = (): React.ReactElement => {
  const { colorScheme } = useTheme();
  const [success, playSuccess] = useReplay('success');
  const [error, playError] = useReplay('error');
  const [isOffline, setIsOffline] = useState(false);
  const [voice, setVoice] = useState<{ stream: MediaStream; stop: () => void } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  useEffect(() => () => voiceRef.current?.stop(), []);
  const toggleMic = (): void => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    if (!voice) setVoice(makeVoice()); // (made on the click: a page's audio starts with a gesture)
    setIsListening(true);
  };
  return (
    <Box
      padding="spacing.10"
      display="flex"
      flexWrap="wrap"
      gap="spacing.9"
      alignItems="flex-end"
      backgroundColor="surface.background.gray.intense"
      borderRadius="medium"
    >
      <StateColumn name="Base (rest)">
        <Ray idle="rest" />
      </StateColumn>
      <StateColumn
        name="Success"
        control={
          <Button size="small" variant="secondary" onClick={playSuccess}>
            Play again
          </Button>
        }
      >
        <Ray idle="rest" outcome={success} />
      </StateColumn>
      <StateColumn
        name="Error"
        control={
          <Button size="small" variant="secondary" onClick={playError}>
            Play again
          </Button>
        }
      >
        <Ray idle="rest" outcome={error} />
      </StateColumn>
      <StateColumn
        name="Offline"
        control={
          <Button size="small" variant="secondary" onClick={() => setIsOffline((v) => !v)}>
            {isOffline ? 'Back online' : 'Go offline'}
          </Button>
        }
      >
        <Ray idle="rest" isOffline={isOffline} />
      </StateColumn>
      <StateColumn
        name={colorScheme === 'dark' ? 'Mic (dark colours)' : 'Mic'}
        control={
          <Button size="small" variant="secondary" onClick={toggleMic}>
            {isListening ? 'Stop' : 'Start'}
          </Button>
        }
      >
        <Ray idle="rest" isListening={isListening} voiceStream={voice?.stream} />
      </StateColumn>
    </Box>
  );
};

/**
 * Every state that isn't an answer's, side by side: his base (rest); `outcome="success"` and `outcome="error"`, played once each time
 * they're set (Play again clears and sets them); `isOffline` (Go offline / Back online); and `isListening` with a `voiceStream`,
 * here a made-up voice (Start / Stop). The light / dark switch is here, not in the toolbar, so switching doesn't start them over.
 */
// the story's own light / dark: its provider's setColorScheme, which themes it again in place (a new `colorScheme` prop wouldn't:
// it's the provider's first scheme, and the toolbar's switch mounts every story again)
const SchemeSwitch = (): React.ReactElement => {
  const { colorScheme, setColorScheme } = useTheme();
  return (
    <Button
      size="small"
      variant="tertiary"
      onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
    >
      {colorScheme === 'dark' ? 'Switch to light' : 'Switch to dark'}
    </Button>
  );
};

const StatesTemplate: StoryFn<typeof Ray> = () => (
  <BladeProvider themeTokens={bladeTheme} colorScheme="light">
    <Box padding="spacing.8" display="flex" flexDirection="column" gap="spacing.6">
      <Box>
        <SchemeSwitch />
      </Box>
      <StatesRow />
    </Box>
  </BladeProvider>
);

export const States = StatesTemplate.bind({});
States.storyName = 'States';
States.parameters = { controls: { disable: true } };

/*
 * Sidekick pull: flow 10.5's Payments sidekick, for reference.
 * The floating bar is a mock of flow 10.5's (its markup, CSS, stroke and ghost text as they are there; not a Blade component). The real
 * pieces are the bar's AI button (Blade's Button, `aiHover="razorsense"`) and RaySidekickPull. The panel is left empty.
 */
const SK = {
  frame: 6, // the dashboard's frame round the card and the panel
  panelW: 460,
  gap: 8, // the open panel's gap to the card
  inMs: 560,
  outMs: 420,
  slide: 40, // the shut panel's extra way past the edge
};
const EXPO = 'cubic-bezier(.16,1,.3,1)';
// the ghost text's suggestions, one after another (every 3.2 s, word by word out of their masks)
const GHOST = [
  'Analyse payment health',
  'Show revenue trend',
  'Retry a failed payment',
  'Show my recent transactions',
  'See today’s payments',
  'How much did I earn yesterday',
  'Total sales this month',
];
const GHOST_EVERY = 3200;
const GHOST_MS = 420;
const GHOST_STAGGER = 70;
// flow 10.5's chat bar stroke (edge9.js, settings/ray-flow9-edge.json; light): a ring at rest with a light going round it, a ring
// following the pointer on hover, a solid ring and a glow when it's active
const EDGE = {
  restA: 0.12,
  restW: 1,
  spinA: 0.99,
  spinSize: 285,
  spinT: 15,
  spinC: '#619bff',
  hovA: 2,
  hovW: 1.75,
  hovSize: 200,
  hovFollow: 90,
  hovC1: '#1566f1',
  hovC2: '#7aa8ff',
  actC: '#7eacfb',
  actA: 1,
  actW: 1.5,
  actO: 0.75,
  glowC: '#1566f1',
  glowA: 0.055,
  glowR: 13,
  glowS: 4,
  glowIn: 0.1,
  ease: 0.32,
};

const SIDEKICK_CSS = `
.skp { position:fixed; inset:0; background:#000; font-family:Inter, -apple-system, system-ui, sans-serif; -webkit-font-smoothing:antialiased; color:#050505; }
.skp-stage { position:fixed; left:${SK.frame}px; top:${SK.frame}px; bottom:${SK.frame}px; right:${
  SK.frame
}px; background:#fff; border-radius:10px; overflow:hidden;
  transition:right ${SK.outMs}ms ${EXPO}; }
.skp.is-open .skp-stage { right:${SK.frame + SK.panelW + SK.gap}px; transition:right ${
  SK.inMs
}ms ${EXPO}; }
.skp-dock { position:absolute; left:50%; bottom:24px; width:630px; max-width:calc(100% - 48px); transform:translateX(-50%); z-index:2;
  transition:opacity .3s ease, transform .45s ${EXPO}; }
.skp.is-open .skp-dock { opacity:0; transform:translate(-50%, 24px); pointer-events:none; }
.skp-bar { position:relative; z-index:1; height:56px; box-sizing:border-box; padding:0 12px; display:flex; align-items:center; gap:12px; border-radius:18px; background:#fff; cursor:text;
  box-shadow:0 6px 6px -3px rgba(0,0,0,.04), 0 3px 3px -1.4px rgba(0,0,0,.04), 0 1px 1px -.5px rgba(0,0,0,.04); }
.skp-ring { position:absolute; inset:-1px; border-radius:inherit; padding:var(--w, 1px); pointer-events:none; z-index:3; opacity:0;
  -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask:linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.skp-field { position:relative; flex:1; height:36px; min-width:0; }
.skp-in { position:absolute; inset:0; width:100%; box-sizing:border-box; margin:0; padding:0 8px; border:0; outline:0; background:transparent; font:400 14px/17px Inter, -apple-system, system-ui, sans-serif; color:#050505; caret-color:#1566f1; }
.skp-ph { position:absolute; left:8px; top:0; bottom:0; display:flex; align-items:center; gap:8px; pointer-events:none; white-space:nowrap; font:400 14px/17px Inter, -apple-system, system-ui, sans-serif; color:rgba(5,5,5,.5); }
.skp.is-typed .skp-ph { visibility:hidden; }
.skp-kbd { display:inline-flex; gap:4px; max-width:60px; overflow:hidden; opacity:1; transition:max-width 420ms ${EXPO}, opacity .2s ease, margin 420ms ${EXPO}; }
.skp-kbd kbd { display:inline-grid; place-items:center; min-width:20px; height:20px; box-sizing:border-box; padding:0 5px; border:1px solid rgba(0,0,0,.1); border-radius:5px; background:#f5f5f5;
  font:500 11px/1 Inter, -apple-system, system-ui, sans-serif; color:rgba(5,5,5,.55); box-shadow:inset 0 -1px 0 rgba(0,0,0,.06); }
.skp.is-active .skp-kbd { max-width:0; opacity:0; margin-right:-8px; }
.skp-pht { position:relative; display:inline-block; height:20px; overflow:visible; transition:width ${GHOST_MS}ms ${EXPO}; }
.skp-pht > span { position:absolute; left:0; top:1px; white-space:nowrap; }
.skp-phm { display:inline-block; overflow:hidden; vertical-align:top; padding:2px 0 3px; margin:-2px 0 -3px; }
.skp-phw { display:inline-block; }
.skp-tab { display:inline-flex; align-items:center; height:18px; padding:0 5px; border:1px solid rgba(0,0,0,.1); border-radius:5px; background:#fafafa; font:500 11px/1 Inter, -apple-system, system-ui, sans-serif; color:rgba(5,5,5,.55);
  opacity:0; transform:translateX(-4px); transition:opacity .25s ease, transform .25s ease; }
.skp.is-active .skp-tab { opacity:1; transform:none; }
.skp-send { flex:none; display:inline-flex; }
.skp-panel { position:fixed; top:${SK.frame}px; right:${SK.frame}px; bottom:${SK.frame}px; width:${
  SK.panelW
}px; box-sizing:border-box; z-index:4; background:#fff; border-radius:10px; overflow:hidden;
  transform:translateX(calc(100% + ${SK.frame + SK.slide}px)); opacity:0; visibility:hidden;
  transition:transform ${SK.outMs}ms ${EXPO}, opacity ${SK.outMs}ms ease, visibility 0s linear ${
  SK.outMs
}ms; }
.skp.is-open .skp-panel { transform:none; opacity:1; visibility:visible; transition:transform ${
  SK.inMs
}ms ${EXPO}, opacity ${SK.inMs / 2}ms ease, visibility 0s; }
`;

const hexRgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h: string | number[], a: number): string => {
  const c = typeof h === 'string' ? hexRgb(h) : h;
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
};
const smooth01 = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

// a point along a rounded rectangle's outline (W x H, corner radius r), u 0..1 of its length, clockwise from the top's middle: one speed all round
const roundRectAt = (W: number, H: number, radius: number, u: number): number[] => {
  const r = Math.max(0, Math.min(radius, W / 2, H / 2));
  const sx = W - 2 * r;
  const sy = H - 2 * r;
  const q = (Math.PI * r) / 2;
  let d = (((u % 1) + 1) % 1) * (2 * sx + 2 * sy + 4 * q);
  const arc = (cx: number, cy: number, a0: number) => (t: number): number[] => {
    const a = a0 + t / r;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const segments: [number, (t: number) => number[]][] = [
    [sx / 2, (t) => [W / 2 + t, 0]],
    [q, arc(W - r, r, -Math.PI / 2)],
    [sy, (t) => [W, r + t]],
    [q, arc(W - r, H - r, 0)],
    [sx, (t) => [W - r - t, H]],
    [q, arc(r, H - r, Math.PI / 2)],
    [sy, (t) => [0, H - r - t]],
    [q, arc(r, r, Math.PI)],
    [sx / 2, (t) => [r + t, 0]],
  ];
  for (const [length, at] of segments) {
    if (d <= length) return at(d);
    d -= length;
  }
  return [W / 2, 0];
};

/** flow 10.5's chat bar stroke on a box (edge9.js), light: its four rings and the active glow, each frame. */
const useBarStroke = (boxRef: React.RefObject<HTMLDivElement>): void => {
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const mk = (): HTMLElement => {
      const ring = document.createElement('i');
      ring.className = 'skp-ring';
      ring.setAttribute('aria-hidden', 'true');
      box.append(ring);
      return ring;
    };
    const rings = { rest: mk(), light: mk(), hover: mk(), active: mk() };
    const pointer = { x: -1e4, y: -1e4 };
    const onMove = (e: PointerEvent): void => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = (): void => {
      pointer.x = -1e4;
      pointer.y = -1e4;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    const st = { hov: 0, s: 0, mx: 0, my: 0, set: false, ang: 0, shadow: '' };
    const baseShadow = getComputedStyle(box).boxShadow;
    const set = (ring: HTMLElement, width: number, background: string, opacity: number): void => {
      ring.style.setProperty('--w', `${width}px`);
      ring.style.background = background;
      ring.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
    };
    let raf = 0;
    let last = 0;
    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      if (w < 40 || h < 20) return;
      const r = box.getBoundingClientRect();
      const isActive = box.matches(':focus-within');
      st.s += ((isActive ? 1 : 0) - st.s) * (1 - Math.exp(-dt / Math.max(0.02, EDGE.ease / 3)));
      // the hover ring: in as the pointer nears the box, eased behind it
      const ox = Math.max(r.left - pointer.x, 0, pointer.x - r.right);
      const oy = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom);
      const dd = Math.hypot(ox, oy);
      const vis = dd <= 24 ? 1 : 1 - smooth01((dd - 24) / 90);
      st.hov += (vis - st.hov) * (1 - Math.exp((-dt * 1000) / 73));
      const tx = pointer.x - r.left + 1;
      const ty = pointer.y - r.top + 1; // (the rings start 1 px outside the box)
      if (!st.set || st.hov < 0.02) {
        st.mx = tx;
        st.my = ty;
        st.set = true;
      } else {
        const k = 1 - Math.exp((-dt * 1000) / EDGE.hovFollow);
        st.mx += (tx - st.mx) * k;
        st.my += (ty - st.my) * k;
      }
      st.ang = (st.ang + (dt * 360) / EDGE.spinT) % 360;
      const rest = 1 - st.s;
      set(rings.rest, EDGE.restW, rgba([0, 0, 0], EDGE.restA), 1);
      const pk = Math.min(1, EDGE.spinA);
      const pl = Math.max(0, Math.min(0.8, (EDGE.spinA - 1) * 0.8)) * 100;
      const radius = (parseFloat(getComputedStyle(box).borderTopLeftRadius) || 24) + 1;
      const [lx, ly] = roundRectAt(w + 2, h + 2, radius, st.ang / 360);
      const rr = Math.max(4, EDGE.spinSize / 2);
      set(
        rings.light,
        EDGE.restW,
        `radial-gradient(circle ${rr.toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, ${rgba(
          EDGE.spinC,
          pk,
        )} 0%, ${rgba(EDGE.spinC, pk)} ${pl.toFixed(1)}%, ${rgba(EDGE.spinC, pk * 0.45)} ${Math.max(
          45,
          pl + 10,
        ).toFixed(1)}%, ${rgba(EDGE.spinC, 0)} 100%)`,
        rest * (1 - st.hov),
      );
      const ry = EDGE.hovSize * 0.47;
      const hk = Math.max(0, EDGE.hovA);
      set(
        rings.hover,
        EDGE.hovW,
        `radial-gradient(${EDGE.hovSize}px ${ry.toFixed(1)}px at ${st.mx.toFixed(
          1,
        )}px ${st.my.toFixed(1)}px, ${rgba(EDGE.hovC1, hk)} 0%, ${rgba(
          EDGE.hovC2,
          0.8 * hk,
        )} 42%, ${rgba(EDGE.hovC2, Math.max(0, hk - 1) * 0.5)} 70%, ${rgba(EDGE.hovC2, 0)} 100%)`,
        st.hov * rest,
      );
      set(rings.active, EDGE.actW, rgba(EDGE.actC, EDGE.actA), EDGE.actO * st.s);
      // the active glow, on the box's own shadow
      const ga = EDGE.glowA * st.s;
      const gi = EDGE.glowIn * st.s;
      const glow: string[] = [];
      if (ga > 0.003)
        glow.push(`0 0 ${EDGE.glowR}px ${EDGE.glowS}px ${rgba(EDGE.glowC, Math.min(1, ga))}`);
      if (gi > 0.003)
        glow.push(
          `inset 0 0 ${Math.max(2, EDGE.glowR * 0.6).toFixed(1)}px ${rgba(EDGE.glowC, gi)}`,
        );
      const shadow = glow.length ? `${baseShadow}, ${glow.join(', ')}` : '';
      if (shadow !== st.shadow) {
        st.shadow = shadow;
        box.style.boxShadow = shadow;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      Object.values(rings).forEach((ring) => ring.remove());
      box.style.boxShadow = '';
    };
  }, [boxRef]);
};

/** flow 10.5's ghost text: the suggestions, each word rising out of its own mask, the old ones rising out the same way. */
const useGhostText = (
  ghostRef: React.RefObject<HTMLSpanElement>,
  isTyped: boolean,
): React.MutableRefObject<number> => {
  const indexRef = useRef(0);
  const isTypedRef = useRef(isTyped);
  isTypedRef.current = isTyped;
  useEffect(() => {
    const ghost = ghostRef.current;
    if (!ghost) return undefined;
    const show = (i: number, shouldAnimate: boolean): void => {
      const old = [...ghost.children].filter((c) => !c.classList.contains('out'));
      const line = document.createElement('span');
      GHOST[i].split(' ').forEach((word, j) => {
        if (j) line.append(' ');
        const mask = document.createElement('span');
        const w = document.createElement('span');
        mask.className = 'skp-phm';
        w.className = 'skp-phw';
        w.textContent = word;
        mask.append(w);
        line.append(mask);
      });
      ghost.append(line);
      ghost.style.width = `${line.offsetWidth}px`;
      for (const o of old) {
        if (!shouldAnimate) {
          o.remove();
          continue;
        }
        o.classList.add('out');
        const words = [...o.querySelectorAll('.skp-phw')];
        words.forEach((w, j) =>
          w.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], {
            duration: GHOST_MS * 0.7,
            delay: j * GHOST_STAGGER * 0.5,
            easing: EXPO,
            fill: 'forwards',
          }),
        );
        setTimeout(() => o.remove(), GHOST_MS * 0.7 + words.length * GHOST_STAGGER * 0.5 + 40);
      }
      if (shouldAnimate)
        [...line.querySelectorAll('.skp-phw')].forEach((w, j) =>
          w.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], {
            duration: GHOST_MS,
            delay: GHOST_MS * 0.25 + j * GHOST_STAGGER,
            easing: EXPO,
            fill: 'backwards',
          }),
        );
    };
    show(0, false);
    void document.fonts?.ready.then(() => show(indexRef.current, false));
    const timer = window.setInterval(() => {
      if (isTypedRef.current) return;
      indexRef.current = (indexRef.current + 1) % GHOST.length;
      show(indexRef.current, true);
    }, GHOST_EVERY);
    return () => {
      window.clearInterval(timer);
      ghost.replaceChildren();
    };
  }, [ghostRef]);
  return indexRef;
};

const SidekickPullTemplate: StoryFn<typeof Ray> = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isTyped, setIsTyped] = useState(false);
  const ghostIndexRef = useGhostText(ghostRef, isTyped);
  useBarStroke(barRef);
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  const open = (): void => {
    const input = inputRef.current;
    if (input) {
      input.value = '';
      input.blur();
    }
    setIsTyped(false);
    setIsOpen(true);
  };

  // ⌘K / Ctrl+K: into the bar; Escape: the panel shuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK' && !isOpen) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return (
    <BladeProvider themeTokens={bladeTheme} colorScheme="light">
      <style>{SIDEKICK_CSS}</style>
      <div
        className={`skp${isOpen ? ' is-open' : ''}${isActive ? ' is-active' : ''}${
          isTyped ? ' is-typed' : ''
        }`}
      >
        {/* the dashboard's card (flow 10.5's Payments): the open panel pushes its right edge in; a click on it shuts the panel */}
        <div
          ref={stageRef}
          className="skp-stage"
          onPointerDown={() => {
            if (isOpen) setIsOpen(false);
          }}
        >
          <div className="skp-dock">
            {/* the floating bar: flow 10.5's, for reference */}
            <div
              ref={barRef}
              className="skp-bar"
              onPointerDown={(e) => {
                if (e.target === inputRef.current || triggerRef.current?.contains(e.target as Node))
                  return;
                e.preventDefault();
                inputRef.current?.focus();
              }}
            >
              <div className="skp-field">
                <input
                  ref={inputRef}
                  className="skp-in"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Ask Ray"
                  onFocus={() => setIsActive(true)}
                  onBlur={() => setIsActive(false)}
                  onInput={(e) => setIsTyped(e.currentTarget.value !== '')}
                  onKeyDown={(e) => {
                    const input = e.currentTarget;
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (input.value.trim()) open();
                    } else if (e.key === 'Escape') input.blur();
                    else if (e.key === 'Tab' && !e.shiftKey && input.value === '') {
                      e.preventDefault();
                      input.value = GHOST[ghostIndexRef.current];
                      setIsTyped(true);
                    }
                  }}
                />
                <div className="skp-ph" aria-hidden="true">
                  <span className="skp-kbd">
                    <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd>
                    <kbd>K</kbd>
                  </span>
                  <span ref={ghostRef} className="skp-pht" />
                  <span className="skp-tab">Tab</span>
                </div>
              </div>
              {/* the AI button: Blade's Button with its RazorSense hover (an arrow at rest, Ask Ray while the bar is active). A press
                  keeps the field's focus, so it stays Ask Ray through the click */}
              <span ref={triggerRef} className="skp-send" onPointerDown={(e) => e.preventDefault()}>
                {isActive ? (
                  <Button
                    variant="primary"
                    color="neutral"
                    size="medium"
                    aiHover="razorsense"
                    onClick={open}
                  >
                    Ask Ray
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    color="neutral"
                    size="medium"
                    aiHover="razorsense"
                    icon={ArrowUpIcon}
                    accessibilityLabel="Ask Ray"
                    onClick={open}
                  />
                )}
              </span>
            </div>
          </div>
        </div>
        {/* the sidekick panel: empty here */}
        <div
          ref={panelRef}
          className="skp-panel"
          role="complementary"
          aria-label="Ray AI"
          aria-hidden={!isOpen}
        />
        <RaySidekickPull
          triggerRef={triggerRef}
          panelRef={panelRef}
          watchedInputRef={inputRef}
          contentRef={stageRef}
          contentGap={SK.gap}
          isOpen={isOpen}
        />
      </div>
    </BladeProvider>
  );
};

export const SidekickPull = SidekickPullTemplate.bind({});
SidekickPull.storyName = 'Sidekick pull';
SidekickPull.parameters = {
  controls: { disable: true },
  layout: 'fullscreen',
  docs: {
    description: {
      story:
        'flow 10.5’s Payments sidekick. Hover the bar’s AI button: Ray pops out of the right edge. Click it (or type and press Enter): he pulls the panel in, and it pushes the card aside. Escape or a click on the card shuts it. The bar is a reference mock of flow 10.5’s; the AI button (Button, `aiHover="razorsense"`) and RaySidekickPull are the real components.',
    },
  },
};
