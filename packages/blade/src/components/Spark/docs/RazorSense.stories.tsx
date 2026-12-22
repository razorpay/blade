/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable consistent-return */
import type { StoryFn, Meta } from '@storybook/react-vite';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { ReactElement } from 'react';
import { m as motion } from 'framer-motion';
import type { RazorSenseProps } from '../RzpGlass/index';
import {
  RazorSense as RazorSenseComponent,
  RazorSenseGradient,
  preloadRazorSenseAssets,
  RazorSenseLoader,
  RazorSenseChat,
  RazorSenseThinking,
  RazorSenseBottomWave,
  RazorSenseChatBackground,
  RazorSenseBackground,
  RazorSenseSuccess,
} from '../';
import { GradientEditor } from './GradientEditor';
import { makeMicVoice, makeSentenceVoice } from './storyVoice';
import type { StoryVoice } from './storyVoice';
import { RazorSenseCardShell } from './RazorSenseCardShell';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { Box } from '~components/Box';
import { Heading, Text } from '~components/Typography';
import { Button } from '~components/Button';
import { ArrowUpIcon, CheckIcon, RayIcon, RazorpayIcon } from '~components/Icons';
import { List, ListItem, ListItemText } from '~components/List';
import { ChatMessage } from '~components/ChatMessage';
import { ChatInput } from '~components/ChatInput';
import { Divider } from '~components/Divider';
import { TextInput } from '~components/Input/TextInput';
import { Link } from '~components/Link';
import { Tabs, TabList, TabItem } from '~components/Tabs';
import { useTheme } from '~components/BladeProvider';

const Page = (): ReactElement => {
  return (
    <StoryPageWrapper
      componentName="RazorSense"
      componentDescription="This is the RazorSense component which can be used for showing a RazorSense effect on the screen. Only for Razorpay products: RazorSense is not under Blade's MIT License (see LICENSE-RAY-RAZORSENSE.md)."
      figmaURL="https://www.figma.com/proto/jubmQL9Z8V7881ayUD95ps/Blade-DSL?type=design&node-id=80952-9051&t=ozxGdqCDqI9hRYY8-1&scaling=min-zoom&page-id=614%3A1&mode=design"
    />
  );
};

export default {
  title: 'Components/RazorSense',
  component: RazorSenseComponent,
  args: {},
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      page: Page,
    },
  },
} as Meta<RazorSenseProps>;

/**
 * every story's ground in dark: flow 10.5's dark page (#131315), the ground the pieces' dark looks are made on. Blade's dark
 * surface.background.gray.moderate is #131415, a level off it; the canvas's own (gray.intense, #1F2123) is lighter, and the pieces'
 * near-black ground showed on it as a darker patch. Light keeps the canvas's own
 */
const useDarkGround = (): 'surface.background.gray.moderate' | undefined =>
  useTheme().colorScheme === 'dark' ? 'surface.background.gray.moderate' : undefined;

const RazorSenseTemplate: StoryFn<typeof RazorSenseComponent> = (args) => {
  const ground = useDarkGround();
  return (
    <Box width="100%" height="100vh" backgroundColor={ground}>
      <RazorSenseComponent preset={args.preset} {...args} />
    </Box>
  );
};

export const Default = RazorSenseTemplate.bind({});

/**
 * RazorSense's loading splash, `RazorSenseLoader`: the Razorpay glyph loops while `isLoading` is true. "Finish loading"
 * sets it to false: the glyph grows and everything fades to the plain background, then `onComplete` is called. Light or dark:
 * Color Scheme in the toolbar.
 *
 * Not the same as Default above: Default is a full-screen background that keeps playing; Loader is a splash that plays while
 * the page loads and then gets out of the way.
 */
export const Loader: StoryFn<typeof RazorSenseLoader> = () => {
  const ground = useDarkGround();
  const [run, setRun] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const replay = (): void => {
    setIsLoading(true);
    setIsComplete(false);
    setRun((n) => n + 1);
  };
  return (
    <Box margin="-32px" position="relative" height="100vh" backgroundColor={ground}>
      <RazorSenseLoader key={run} isLoading={isLoading} onComplete={() => setIsComplete(true)} />
      <Box
        position="absolute"
        bottom="spacing.5"
        left="spacing.5"
        display="flex"
        gap="spacing.4"
        alignItems="center"
      >
        <Button
          size="small"
          variant="secondary"
          isDisabled={!isLoading}
          onClick={() => setIsLoading(false)}
        >
          Finish loading
        </Button>
        <Button size="small" variant="tertiary" onClick={replay}>
          Replay
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {isComplete ? 'onComplete fired' : isLoading ? 'Loading' : 'Finishing'}
        </Text>
      </Box>
    </Box>
  );
};
Loader.storyName = 'Loader';
Loader.parameters = { controls: { disable: true } };

/**
 * RazorSense follows Blade's color scheme, with no dark-mode prop: in `dark`, every preset draws its own dark look (and its dark
 * still, when it can't animate). Here `preset="default"`, as today's screens use it.
 */
export const ColorSchemeAware: StoryFn<typeof RazorSenseComponent> = () => {
  const { colorScheme, setColorScheme } = useTheme();

  return (
    <Box display="flex" flexDirection="column" height="100vh" gap="spacing.4">
      <Box display="flex" alignItems="center" gap="spacing.4">
        <Button
          variant="secondary"
          size="medium"
          onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
        >
          Toggle color scheme
        </Button>
        <Text color="surface.text.gray.muted">
          Current color scheme:{' '}
          <Text as="span" weight="semibold">
            {colorScheme}
          </Text>
        </Text>
      </Box>
      <Box flex="1" position="relative">
        <RazorSenseComponent width="100%" height="100%" preset="default" />
      </Box>
    </Box>
  );
};
ColorSchemeAware.storyName = 'Color Scheme Aware';

/**
 * `RazorSense` paused from its mount, as today's screens use it: it shows its still (the frame it would hold), with no GPU memory,
 * and calls `onLoad` as the still shows. `startTime`, `animateLightIndependently` and `lightStartFrame` apply only to `rippleWave`.
 */
export const DefaultPaused = RazorSenseTemplate.bind({});
DefaultPaused.args = {
  paused: true,
  startTime: 8,
  animateLightIndependently: true,
  lightStartFrame: 0,
};

/**
 * RazorSense's big piece for a page's background, `RazorSenseBackground` (what `RazorSense`'s `default` draws), as the login page
 * has it: soft fluted bands drifting
 * and breathing, its colours on a slow loop of their own. It fills its box; the piece is placed as designed and the box cuts off
 * what falls outside it (only that part is drawn). Light and dark are their own tunings: switch them in the bar. It starts
 * paused (`isPaused`, on its first frame): Play runs it.
 */
export const Background: StoryFn<{ scale: number }> = ({ scale }) => {
  const ground = useDarkGround();
  const { colorScheme, setColorScheme } = useTheme();
  const [isPaused, setIsPaused] = useState(true);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor={ground}
    >
      <Box display="flex" gap="spacing.3" alignItems="center" padding="spacing.4">
        <Button
          size="small"
          variant="secondary"
          onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
        >
          {colorScheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
        <Button size="small" variant="secondary" onClick={() => setIsPaused((v) => !v)}>
          {isPaused ? 'Play' : 'Pause'}
        </Button>
      </Box>
      <Box flex="1" position="relative">
        <RazorSenseBackground isPaused={isPaused} scale={scale} />
      </Box>
    </Box>
  );
};
Background.storyName = 'Background';
// (shown smaller than the login page has it: at 1, on Storybook's canvas, it reads too big; Scale takes it back up to 1 and past)
Background.args = { scale: 0.8 };
Background.argTypes = {
  scale: {
    control: { type: 'range', min: 0.75, max: 1.25, step: 0.05 },
    description:
      'The piece bigger or smaller, round the middle of its box (1: as the login page has it)',
  },
};
Background.parameters = { controls: { include: ['scale'] } };

/** the controls the pieces' stories share: the box the effect fits (the chat input sits centred in it), the effect's scale, and where it sits */
type EffectControls = { width: number; height: number; scale: number; x: number; y: number };
const effectArgTypes = (width: { min: number; max: number }) => ({
  width: {
    control: { type: 'range', ...width, step: 4 },
    description: "The chat input's width (px): the effect fits it",
  },
  height: {
    control: { type: 'range', min: 0, max: 320, step: 2 },
    description:
      "The box the effect fits (px), the chat input centred in it; 0: the input's own height",
  },
  scale: {
    control: { type: 'range', min: 0.75, max: 1.25, step: 0.05 },
    description: 'The effect bigger or smaller',
  },
  x: {
    control: { type: 'range', min: -400, max: 400, step: 4 },
    description: 'Moves it across (px)',
  },
  y: { control: { type: 'range', min: -300, max: 300, step: 4 }, description: 'Moves it up (px)' },
});
/**
 * the one-line chat input a chat has under its answers, as flow 10.5's (its pill one line tall; ChatInput is two rows and its
 * action bar): a TextInput with its send button
 */
const OneLineChatInput = () => {
  const [text, setText] = useState('');
  return (
    <TextInput
      accessibilityLabel="Ask anything"
      placeholder="Ask anything..."
      size="large"
      value={text}
      onChange={({ value }) => setText(value ?? '')}
      onSubmit={() => setText('')}
      trailing={
        <Button
          icon={ArrowUpIcon}
          size="xsmall"
          accessibilityLabel="Send"
          isDisabled={!text}
          onClick={() => setText('')}
        />
      }
    />
  );
};

/** the chat input, in the box the controls size and place */
const ControlledInput = ({
  height,
  isUiHidden = false,
  isOneLine = false,
}: {
  height: number;
  isUiHidden?: boolean;
  isOneLine?: boolean;
}) => (
  <div
    style={{
      minHeight: height || undefined,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      opacity: isUiHidden ? 0 : 1,
      transition: 'opacity 0.2s',
    }}
  >
    {isOneLine ? <OneLineChatInput /> : <ChatInput placeholder="Ask anything..." />}
  </div>
);

/**
 * RazorSense behind the chat input on a landing, `RazorSenseChatBackground`: the background of a chat input on its own (a
 * landing, a home screen), not of `RazorSenseChat` (an assistant chat draws its own: Bottom Surge). Wrap the chat input and a
 * soft fluted strip sits behind it, drifting and breathing. Type in it to see its typing surge: it pulses with the typing and dies back down after.
 * The controls size the box it fits, scale it and move it. Hide UI makes the chat input see-through, so only RazorSense shows
 * (it still takes typing while hidden). Go offline: it fades away under its colours (`isOffline`); back online, it fades back in,
 * and turned round mid-way, it goes back from where it is.
 */
export const ChatBackground: StoryFn<EffectControls> = ({ width, height, scale, x, y }) => {
  const ground = useDarkGround();
  const [isUiHidden, setIsUiHidden] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  return (
    <Box
      margin="-32px"
      position="relative"
      height="100vh"
      overflow="hidden"
      backgroundColor={ground}
    >
      <Box
        height="100%"
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        paddingX="spacing.6"
      >
        <div style={{ width: '100%', maxWidth: width, position: 'relative', left: x, top: -y }}>
          <RazorSenseChatBackground scale={scale} isOffline={isOffline}>
            <ControlledInput height={height} isUiHidden={isUiHidden} />
          </RazorSenseChatBackground>
        </div>
      </Box>
      <Box position="absolute" bottom="spacing.5" left="spacing.5" display="flex" gap="spacing.3">
        <Button size="small" variant="secondary" onClick={() => setIsUiHidden((v) => !v)}>
          {isUiHidden ? 'Show UI' : 'Hide UI'}
        </Button>
        <Button size="small" variant="secondary" onClick={() => setIsOffline((v) => !v)}>
          {isOffline ? 'Back online' : 'Go offline'}
        </Button>
      </Box>
    </Box>
  );
};
ChatBackground.args = { width: 840, height: 0, scale: 1, x: 0, y: 0 };
ChatBackground.argTypes = effectArgTypes({ min: 280, max: 1260 });
ChatBackground.parameters = {
  controls: { include: ['width', 'height', 'scale', 'x', 'y'] },
};
ChatBackground.storyName = 'Chat Background';

/**
 * `RazorSense`'s `zoomed` as today's screens use it: in an 800 x 250 box behind a loading message, a thinking band, it draws
 * RazorSense 2.0's thinking glow.
 */
export const Zoomed: StoryFn<typeof RazorSenseComponent> = () => {
  return (
    <Box position="relative" display="flex" alignItems="center" height="400px" width="100%">
      <Box
        width="800px"
        height="250px"
        position="absolute"
        top="40px"
        left="0px"
        right="0px"
        bottom="0px"
        margin="auto"
        zIndex={0}
      >
        <RazorSenseComponent preset="zoomed" width="100%" height="100%" />
      </Box>
      <Box marginLeft="200px" position="relative" zIndex={1} maxWidth="500px">
        <ChatMessage
          senderType="other"
          leading={<RayIcon size="xlarge" color="surface.icon.onSea.onSubtle" />}
          isLoading={true}
          loadingText={['Thinking...', 'Processing your request...']}
        >
          <Text color="surface.text.gray.normal" size="medium">
            Your KYC has been verified successfully. All documents are in order and your identity
            has been confirmed.
          </Text>
        </ChatMessage>
      </Box>
    </Box>
  );
};

/**
 * RazorSense thinking behind a loading `ChatMessage` (`isLoading` with its `loadingText`), inside a `RazorSenseChat` (what
 * `RazorSense`'s `zoomed` draws in a thinking band). Nothing else changes on the message: inside the chat its loading text shows as
 * RazorSense's thinking label and the chat thinks behind it. "Finish loading" sets `isLoading` to false: the answer shows and the thinking surges down into the
 * `RazorSenseBottomWave` under the chat input. "Load again" brings it back up.
 */
export const Chat: StoryFn<typeof RazorSenseChat> = () => {
  const [isLoading, setIsLoading] = useState(true);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor="surface.background.gray.moderate"
    >
      <Box
        display="flex"
        gap="spacing.4"
        alignItems="center"
        paddingX="spacing.5"
        paddingY="spacing.4"
        borderBottomWidth="thin"
        borderBottomColor="surface.border.gray.muted"
      >
        <Button
          size="small"
          variant="secondary"
          isDisabled={!isLoading}
          onClick={() => setIsLoading(false)}
        >
          Finish loading
        </Button>
        <Button
          size="small"
          variant="secondary"
          isDisabled={isLoading}
          onClick={() => setIsLoading(true)}
        >
          Load again
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {isLoading ? 'isLoading: true' : 'isLoading: false'}
        </Text>
      </Box>
      <Box flex="1" minHeight="0px">
        <RazorSenseChat>
          <Box
            display="flex"
            flexDirection="column"
            height="100%"
            maxWidth="800px"
            marginX="auto"
            paddingX="spacing.6"
          >
            <Box flex="1" paddingY="spacing.9">
              <ChatMessage
                senderType="other"
                leading={<RayIcon size="xlarge" color="surface.icon.onSea.onSubtle" />}
                isLoading={isLoading}
                loadingText={['Thinking...', 'Processing your request...']}
              >
                <Text color="surface.text.gray.normal" size="medium">
                  Your KYC has been verified successfully. All documents are in order and your
                  identity has been confirmed.
                </Text>
              </ChatMessage>
            </Box>
            <Box paddingBottom="spacing.4" display="flex" flexDirection="column" gap="spacing.3">
              <RazorSenseBottomWave>
                <ChatInput placeholder="Ask anything..." />
              </RazorSenseBottomWave>
              <Text size="small" color="surface.text.gray.muted" textAlign="center">
                Ray is AI and can make mistakes. Please check important information.
              </Text>
            </Box>
          </Box>
        </RazorSenseChat>
      </Box>
    </Box>
  );
};
Chat.storyName = 'Chat';
Chat.parameters = { controls: { disable: true } };

const BottomWaveTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  return (
    <Box margin="-32px" position="relative" height="100vh">
      {/* RazorSense at the bottom */}
      <Box position="absolute" bottom="-40px" left="0px" right="0px">
        <RazorSenseComponent
          width="100%"
          height="250px"
          preset="bottomWave"
          backgroundColor={[1, 1, 1]}
        />
      </Box>
      {/* ChatInput in the middle, offset 8px from bottom */}
      <Box
        position="absolute"
        bottom="24px"
        left="0px"
        right="0px"
        display="flex"
        justifyContent="center"
        paddingX="spacing.4"
      >
        <Box width="100%" maxWidth="600px">
          <ChatInput placeholder="Ask anything..." />
        </Box>
      </Box>
    </Box>
  );
};
/**
 * `RazorSense`'s `bottomWave` as today's screens use it: a 250 px box at the page's bottom with the chat input laid over it. It
 * draws `RazorSenseBottomWave`'s wave, settled under the input and pulsing as it's typed in. `backgroundColor` applies only to
 * `rippleWave`.
 */
export const BottomWave = BottomWaveTemplate.bind({});

/**
 * RazorSense's bottom wave, `RazorSenseBottomWave` (what `RazorSense`'s `bottomWave` draws): wrap the chat input (here a one-line one, as a chat has under its answers)
 * and a faint wave settles under it, its path drifting.
 * Type in it to see the typing surge: it pulses with the typing and dies back down after. "Finish with success" and "Finish with
 * error" set its `outcome`, as an app does once an answer that ran a task has filled in (the surge has long settled into the wave
 * by then): its green or red splash plays once and ends at its rest. "Go offline" drops it below the page (`isOffline`). The
 * buttons only set those props. The controls size the box it settles under, scale it and move it.
 */
export const BottomWaveComponent: StoryFn<EffectControls> = ({ width, height, scale, x, y }) => {
  const ground = useDarkGround();
  const [outcome, setOutcome] = useState<'success' | 'error' | undefined>();
  const [isOffline, setIsOffline] = useState(false);
  // (an outcome plays once each time it's set: cleared first, so the same one plays again)
  const finish = (next: 'success' | 'error') => {
    setOutcome(undefined);
    window.setTimeout(() => setOutcome(next), 50);
  };
  return (
    <Box
      margin="-32px"
      position="relative"
      height="100vh"
      overflow="hidden"
      backgroundColor={ground}
    >
      <Box
        position="absolute"
        top="spacing.0"
        left="spacing.0"
        right="spacing.0"
        display="flex"
        gap="spacing.3"
        alignItems="center"
        padding="spacing.4"
        zIndex={1}
      >
        <Button size="small" variant="secondary" onClick={() => finish('success')}>
          Finish with success
        </Button>
        <Button size="small" variant="secondary" onClick={() => finish('error')}>
          Finish with error
        </Button>
        <Button size="small" variant="secondary" onClick={() => setIsOffline((v) => !v)}>
          {isOffline ? 'Back online' : 'Go offline'}
        </Button>
      </Box>
      <Box
        position="absolute"
        bottom="spacing.4"
        left="spacing.0"
        right="spacing.0"
        display="flex"
        flexDirection="column"
        alignItems="center"
        gap="spacing.3"
        paddingX="spacing.4"
      >
        <div style={{ width: '100%', maxWidth: width, position: 'relative', left: x, top: -y }}>
          <RazorSenseBottomWave scale={scale} outcome={outcome} isOffline={isOffline}>
            <ControlledInput height={height} isOneLine />
          </RazorSenseBottomWave>
        </div>
        {/* positioned, so it shows over the wave (on its own the wave draws over what's next to the input; inside a
        RazorSenseChat it's behind everything) */}
        <Box position="relative">
          <Text size="small" color="surface.text.gray.muted" textAlign="center">
            Ray is AI and can make mistakes. Please check important information.
          </Text>
        </Box>
      </Box>
    </Box>
  );
};
BottomWaveComponent.args = { width: 760, height: 0, scale: 1, x: 0, y: 0 };
BottomWaveComponent.argTypes = effectArgTypes({ min: 280, max: 1260 });
BottomWaveComponent.parameters = {
  controls: { include: ['width', 'height', 'scale', 'x', 'y'] },
};
BottomWaveComponent.storyName = 'Bottom Wave Component';

/**
 * RazorSense's bottom surge, `RazorSenseChat`: thinking loops on the `RazorSenseThinking` label while it's shown.
 * "Finish thinking" swaps it for the answer: the thinking surges down into the `RazorSenseBottomWave` under the chat input and
 * settles there. "Think again" shows it again: the wave rises back up to the label (the surge, backwards) and thinks on. "Go
 * offline" drops the wave below the chat (`isOffline`); back online, it rises back. (An answer's success or error plays on the
 * wave after it has settled: `outcome`, in Bottom Wave Component.)
 */
export const BottomSurge: StoryFn<typeof RazorSenseChat> = () => {
  const [isThinking, setIsThinking] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor="surface.background.gray.moderate"
    >
      <Box
        display="flex"
        gap="spacing.4"
        alignItems="center"
        paddingX="spacing.5"
        paddingY="spacing.4"
        borderBottomWidth="thin"
        borderBottomColor="surface.border.gray.muted"
      >
        <Button
          size="small"
          variant="secondary"
          isDisabled={!isThinking}
          onClick={() => setIsThinking(false)}
        >
          Finish thinking
        </Button>
        <Button
          size="small"
          variant="secondary"
          isDisabled={isThinking}
          onClick={() => setIsThinking(true)}
        >
          Think again
        </Button>
        <Button size="small" variant="secondary" onClick={() => setIsOffline((v) => !v)}>
          {isOffline ? 'Back online' : 'Go offline'}
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {isOffline ? 'Offline' : isThinking ? 'Thinking' : 'Bottom wave'}
        </Text>
      </Box>
      <Box flex="1" minHeight="0px">
        <RazorSenseChat isOffline={isOffline}>
          <Box
            display="flex"
            flexDirection="column"
            height="100%"
            maxWidth="800px"
            marginX="auto"
            paddingX="spacing.6"
          >
            <Box
              flex="1"
              display="flex"
              flexDirection="column"
              gap="spacing.8"
              paddingY="spacing.9"
            >
              <Box alignSelf="flex-end" maxWidth="70%">
                <ChatMessage senderType="self">How is my business doing today?</ChatMessage>
              </Box>
              {isThinking ? (
                <RazorSenseThinking>Searching your settlements…</RazorSenseThinking>
              ) : (
                <Text color="surface.text.gray.normal" size="large">
                  Your payments are up 12% on last week: ₹4.2L collected across 1,284 transactions,
                  with a 98.6% success rate. Settlements are on schedule; the next one, ₹1.1L, lands
                  tomorrow morning.
                </Text>
              )}
            </Box>
            <Box paddingBottom="spacing.4" display="flex" flexDirection="column" gap="spacing.3">
              <RazorSenseBottomWave>
                <ChatInput placeholder="Ask anything..." />
              </RazorSenseBottomWave>
              <Text size="small" color="surface.text.gray.muted" textAlign="center">
                Ray is AI and can make mistakes. Please check important information.
              </Text>
            </Box>
          </Box>
        </RazorSenseChat>
      </Box>
    </Box>
  );
};
BottomSurge.storyName = 'Bottom Surge';
BottomSurge.parameters = { controls: { disable: true } };

/** a landing's suggested questions, by category (flow 10.5's) */
const SUGGESTIONS: Record<string, string[]> = {
  Recommended: [
    'How is my business doing today?',
    'Show me a summary of my payments',
    'What needs my attention today?',
  ],
  Transactions: [
    'Show me today’s transactions',
    'Why did my recent payments fail?',
    'Help me find a payment',
  ],
  Settlements: [
    'When will my recent settlements reach my account?',
    'Show me the deductions from the last settlement',
    'Am I eligible to get my money today?',
  ],
  'Growing my business': [
    'How can I improve my payment success rate?',
    'How can I accept international payments?',
    'Help me grow my business',
  ],
  Account: [
    'Show me my account details',
    'How do I update my business information?',
    'Help me manage my team',
  ],
};

/**
 * the tray of suggested questions under a landing's chat input, as flow 10.5's: tucked under the input's bottom edge (the input over
 * its top), its tabs and their questions. Opaque, so RazorSense behind the input shows round the input but not under the tray. Laid
 * inside RazorSenseChatBackground over its canvas and under the input (out of the flow, so the background still fits the input)
 */
const SuggestionTray = ({ onPick }: { onPick: (question: string) => void }) => {
  const [category, setCategory] = useState('Settlements');
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 'calc(100% - 20px)', zIndex: 0 }}>
      <Box
        backgroundColor="surface.background.gray.subtle"
        borderWidth="thin"
        borderColor="surface.border.gray.muted"
        borderBottomLeftRadius="xlarge"
        borderBottomRightRadius="xlarge"
        paddingTop="spacing.8"
        paddingX="spacing.3"
        paddingBottom="spacing.3"
      >
        <Tabs value={category} onChange={setCategory} variant="borderless" size="small">
          <TabList>
            {Object.keys(SUGGESTIONS).map((name) => (
              <TabItem key={name} value={name}>
                {name}
              </TabItem>
            ))}
          </TabList>
        </Tabs>
        <Box display="flex" flexDirection="column" gap="spacing.2" paddingTop="spacing.3">
          {SUGGESTIONS[category].map((question) => (
            <Box key={question} paddingX="spacing.4" paddingY="spacing.2">
              <Link variant="button" color="neutral" size="small" onClick={() => onPick(question)}>
                {question}
              </Link>
            </Box>
          ))}
        </Box>
      </Box>
    </div>
  );
};

/**
 * RazorSense listening (`isListening`, with the page's own microphone stream as `voiceStream`): on a landing
 * (`RazorSenseChatBackground`, the voice dashboard: Chat Background listening) its strip morphs into a row of blobs along its line; under a chat's input
 * (`RazorSenseChat`'s bottom wave, the voice bottom) a row of blobs grows on the wave's top edge, breathing while it's silent. Each
 * blob is a pitch band of the voice. On the landing the suggested questions' tray sits under the input, as on flow 10.5's: the voice look
 * shows round the input, the tray over what's below it. "Listen" starts it with a made-up sentence (or your microphone, with "Use my mic": the story
 * opens it, as an app's dictation would; RazorSense only reads it). "Stop" morphs it back.
 */
export const Voice: StoryFn<typeof RazorSenseChat> = () => {
  const ground = useDarkGround();
  const [place, setPlace] = useState<'landing' | 'chat'>('landing');
  const [isMic, setIsMic] = useState(false);
  const [voice, setVoice] = useState<StoryVoice | null>(null);
  const [note, setNote] = useState('');
  const [question, setQuestion] = useState('');
  const voiceRef = useRef<StoryVoice | null>(null);
  voiceRef.current = voice;
  const stop = () => {
    voiceRef.current?.stop();
    setVoice(null);
  };
  const listen = async (useMic: boolean) => {
    voiceRef.current?.stop();
    const next = useMic ? await makeMicVoice() : makeSentenceVoice();
    setVoice(next);
    setNote(
      next
        ? ''
        : useMic
        ? 'The microphone was blocked: allow it in the address bar, then listen again.'
        : 'This browser has no Web Audio.',
    );
  };
  // (its voice stopped when the story goes)
  useEffect(() => () => voiceRef.current?.stop(), []);
  const isListening = Boolean(voice);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor={place === 'chat' ? 'surface.background.gray.moderate' : ground}
    >
      <Box
        display="flex"
        gap="spacing.4"
        alignItems="center"
        paddingX="spacing.5"
        paddingY="spacing.4"
        borderBottomWidth="thin"
        borderBottomColor="surface.border.gray.muted"
      >
        <Button
          size="small"
          variant="secondary"
          onClick={() => (isListening ? stop() : void listen(isMic))}
        >
          {isListening ? 'Stop' : 'Listen'}
        </Button>
        <Button
          size="small"
          variant="secondary"
          onClick={() => {
            setIsMic(!isMic);
            if (isListening) void listen(!isMic);
          }}
        >
          {isMic ? 'Use a made-up sentence' : 'Use my mic'}
        </Button>
        <Button
          size="small"
          variant="secondary"
          onClick={() => setPlace((v) => (v === 'landing' ? 'chat' : 'landing'))}
        >
          {place === 'landing' ? 'Show bottom' : 'Show default'}
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {note ||
            (isListening
              ? `Listening: ${isMic ? 'your microphone' : 'a made-up sentence'}`
              : 'Not listening')}
        </Text>
      </Box>
      {place === 'landing' ? (
        <Box
          flex="1"
          minHeight="0px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          paddingX="spacing.6"
          overflow="hidden"
        >
          <div style={{ width: '100%', maxWidth: 840 }}>
            <RazorSenseChatBackground isListening={isListening} voiceStream={voice?.stream}>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <ChatInput
                  placeholder="Ask anything..."
                  value={question}
                  onChange={({ value }) => setQuestion(value ?? '')}
                />
              </div>
              <SuggestionTray onPick={setQuestion} />
            </RazorSenseChatBackground>
          </div>
        </Box>
      ) : (
        <Box flex="1" minHeight="0px">
          <RazorSenseChat isListening={isListening} voiceStream={voice?.stream}>
            <Box
              display="flex"
              flexDirection="column"
              height="100%"
              maxWidth="800px"
              marginX="auto"
              paddingX="spacing.6"
            >
              <Box
                flex="1"
                display="flex"
                flexDirection="column"
                gap="spacing.8"
                paddingY="spacing.9"
              >
                <Box alignSelf="flex-end" maxWidth="70%">
                  <ChatMessage senderType="self">How is my business doing today?</ChatMessage>
                </Box>
                <Text color="surface.text.gray.normal" size="large">
                  Your payments are up 12% on last week: ₹4.2L collected across 1,284 transactions,
                  with a 98.6% success rate. Settlements are on schedule; the next one, ₹1.1L, lands
                  tomorrow morning.
                </Text>
              </Box>
              <Box paddingBottom="spacing.4" display="flex" flexDirection="column" gap="spacing.3">
                <RazorSenseBottomWave>
                  <ChatInput placeholder="Ask anything..." />
                </RazorSenseBottomWave>
                <Text size="small" color="surface.text.gray.muted" textAlign="center">
                  Ray is AI and can make mistakes. Please check important information.
                </Text>
              </Box>
            </Box>
          </RazorSenseChat>
        </Box>
      )}
    </Box>
  );
};
Voice.storyName = 'Voice';
Voice.parameters = { controls: { disable: true } };

type CardControls = { width: number; height: number; ctaLabel: string };
/**
 * The shell of the agentic dashboard's cards: what every card shares, whatever it shows. Hover it (or tab to its CTA): it lifts
 * with a soft shadow under its stroke, RazorSense plays once along its bottom, and a wash runs through its CTA (at rest, the
 * wash comes round every 3.8 s). Size it with the controls: RazorSense stays on the bottom at its own height, and its sweep,
 * which starts before the card and ends past it, stretches with the card's width on the same timing. Toggle the color scheme
 * from the toolbar for dark.
 */
export const RazorSenseCard: StoryFn<CardControls> = ({ width, height, ctaLabel }) => {
  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      padding="spacing.8"
      backgroundColor="surface.background.gray.moderate"
    >
      <RazorSenseCardShell width={width} height={height} ctaLabel={ctaLabel}>
        <Text size="small" color="surface.text.gray.muted">
          The card&apos;s content
        </Text>
      </RazorSenseCardShell>
    </Box>
  );
};
RazorSenseCard.args = { width: 265, height: 240, ctaLabel: 'See all payments' };
RazorSenseCard.argTypes = {
  width: {
    control: { type: 'range', min: 200, max: 960, step: 4 },
    description: "The card's width (px): RazorSense's sweep stretches with it",
  },
  height: {
    control: { type: 'range', min: 140, max: 480, step: 2 },
    description: "The card's height (px): RazorSense stays on its bottom",
  },
  ctaLabel: { control: { type: 'text' }, description: "The CTA's text" },
};
RazorSenseCard.parameters = { controls: { include: ['width', 'height', 'ctaLabel'] } };
RazorSenseCard.storyName = 'RazorSense Card';

const RazorSensePropsTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  return (
    <Box padding="spacing.8" maxWidth="800px">
      <Heading size="xlarge" marginBottom="spacing.6">
        RazorSense Props
      </Heading>

      <Text marginBottom="spacing.8" color="surface.text.gray.muted">
        RazorSense draws its &quot;default&quot;, &quot;zoomed&quot;, &quot;bottomWave&quot; and
        &quot;circleSlideUp&quot; presets with RazorSense 2.0. For those presets only the props
        under &quot;Every preset&quot; take effect. The others are accepted and ignored, with no
        warnings, and still apply to &quot;rippleWave&quot;, which is drawn as before.
      </Text>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Every preset
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">width</Text> - CSS width (default: &quot;100%&quot;)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">height</Text> - CSS height (default: &quot;100%&quot;)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">preset</Text> - What it draws. &quot;default&quot; (or no
              preset): RazorSenseBackground&apos;s look, filling the box. &quot;zoomed&quot;: the
              2.0 thinking glow in a thinking band (at most 320 px tall and at least twice as wide),
              RazorSenseBackground&apos;s look in a bigger box. &quot;bottomWave&quot;:
              RazorSenseBottomWave&apos;s wave, settled under the chat input laid over the box.
              &quot;circleSlideUp&quot;: RazorSenseSuccess&apos;s orb alone, handing over to the
              screen&apos;s own tick about 1 s after onLoad. &quot;rippleWave&quot;: drawn as
              before.
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">paused</Text> - Holds it on a still frame (default: false). It
              holds its first frame and calls onLoad as it shows. &quot;default&quot; paused from
              its mount shows that frame as a still, with no GPU memory, until it plays.
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">onLoad</Text> - Called once it&apos;s showing, as its first
              frame draws (where it can&apos;t play, at once)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">onError</Text> - Called when it can&apos;t animate here (it
              shows a still instead, or for &quot;circleSlideUp&quot; nothing); receives an Error.
              Not called with reduced motion, which is the reader&apos;s setting, not a failure
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">className, style</Text> - On its box
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">orbSize</Text> - &quot;circleSlideUp&quot; only: its
              orb&apos;s size, as RazorSenseSuccess&apos;s (1 its approved size, 0.4 to 1.5). Unset,
              it grows and shrinks with its box as today&apos;s circle does
            </ListItemText>
          </ListItem>
        </List>
        <Text size="small" color="surface.text.gray.muted" marginTop="spacing.3">
          Note: It resizes with its box, and steps down on a weak device, shows a still under
          reduced motion or where it can&apos;t animate, and frees its GPU memory off screen.
        </Text>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Playback Control (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">startTime</Text> - Video start time in seconds (default: 0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">endTime</Text> - Video end time in seconds (default: 14)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">playbackRate</Text> - Video playback rate multiplier (default:
              1.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">animateLightIndependently</Text> - Animate light effect
              independently of video (default: true)
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Effect Toggles (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">enableDisplacement</Text> - Enable displacement effect
              (default: true)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">enableColorama</Text> - Enable colorama color grading
              (default: true)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">enableBloom</Text> - Enable bloom post-processing (default:
              true)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">enableLightSweep</Text> - Enable light sweep effect (default:
              true)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">enableCenterElement</Text> - Toggle center element (default:
              true)
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Zoom & Pan (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">zoom</Text> - Zoom level (1.0 = normal, 2.0 = 2x) (default:
              1.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">panX</Text> - Horizontal pan offset (-1 to 1) (default: 0.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">panY</Text> - Vertical pan offset (-1 to 1) (default: 0.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">edgeFeather</Text> - Per-side edge feathering [top, right,
              bottom, left] (0-1)
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Colorama Config (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">gradientMapBlend</Text> - Cross-fade between gradient maps
              (0.0-1.0) (default: 0.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">cycleRepetitions</Text> - Stretch/compress gradient index
              (default: 1.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">cycleSpeed</Text> - Cycling animation speed (default: 0.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">modifyGamma</Text> - Gamma curve for color grading (default:
              1.05)
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Displacement Config (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">numSegments</Text> - Number of glass slits (default: 45.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">slitAngle</Text> - Angle of slits in radians (default: 0.15)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">displacementX</Text> - X displacement in pixels (default:
              -12.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">displacementY</Text> - Y displacement in pixels (default:
              20.0)
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Asset Customization (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">imageSrc</Text> - URL to static image (replaces video)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">gradientMapSrc</Text> - URL to gradient map for colorama
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">gradientMap2Src</Text> - URL to second gradient map for
              blending
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">gradientMapCanvas</Text> - Canvas element for runtime gradient
              hot-swap
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">assetsPath</Text> - Base CDN path for default assets
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Light & Color Correction (rippleWave only)
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">lightIntensity</Text> - Strength of light sweep (default: 0.2)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">ccBlackPoint</Text> - Levels black point (default: 0.0)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">ccWhitePoint</Text> - Levels white point (default: 0.9)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">ccGamma</Text> - Output gamma (default: 1.2)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">backgroundColor</Text> - Background color RGB array [0-1, 0-1,
              0-1] to blend the effect with background color.
            </ListItemText>
          </ListItem>
        </List>
      </Box>
    </Box>
  );
};

export const RazorSensePropsExplanation = RazorSensePropsTemplate.bind({});
RazorSensePropsExplanation.storyName = 'RazorSense Props';

const RzpGlassSuccessAnimationTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [assetsPreloaded, setAssetsPreloaded] = useState(false);

  useEffect(() => {
    preloadRazorSenseAssets('circleSlideUp')
      .then(() => {
        setAssetsPreloaded(true);
      })
      .catch((error) => {
        console.error('Failed to preload assets:', error);
      });
  }, []);

  if (!assetsPreloaded) {
    return <div>Loading...</div>;
  }

  return (
    <Box display="flex" flexDirection="column" height="100vh">
      {/* Main area: shader display */}
      <Box
        flex="1"
        position="relative"
        backgroundColor="surface.background.gray.intense"
        overflow="hidden"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        {/* Success UI Card */}
        <Box
          position="relative"
          zIndex={100}
          backgroundColor="surface.background.gray.intense"
          padding="spacing.10"
          borderRadius="large"
          display="flex"
          flexDirection="column"
          alignItems="center"
          gap="spacing.6"
          maxWidth="500px"
          width="90%"
        >
          {/* Success Icon with RzpGlass animation */}
          <Box position="relative" width="80px" height="80px">
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: isLoaded ? 0 : 1,
              }}
              transition={{
                delay: isLoaded ? 0.5 : 0,
                duration: isLoaded ? 1.5 : 0.3,
                ease: 'easeOut',
              }}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -45%)',
              }}
            >
              <RazorSenseComponent
                width="500px"
                height="800px"
                preset="circleSlideUp"
                edgeFeather={[0, 0, 0.2, 0]}
                onLoad={() => setIsLoaded(true)}
              />
            </motion.div>

            {/* Success Icon */}
            <motion.div
              initial={{
                scale: 0,
                opacity: 0,
              }}
              animate={{
                scale: isLoaded ? 1 : 0,
                opacity: isLoaded ? 1 : 0,
              }}
              transition={{
                delay: 1,
                duration: 0.5,
                ease: [0.34, 1.56, 0.64, 1],
              }}
              style={{
                position: 'relative',
                zIndex: 1,
              }}
            >
              <Box
                backgroundColor="feedback.background.positive.subtle"
                borderRadius="max"
                width="80px"
                height="80px"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <CheckIcon size="xlarge" color="feedback.icon.positive.intense" />
              </Box>
            </motion.div>
          </Box>

          <motion.div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
              width: '100%',
            }}
            initial="hidden"
            animate={isLoaded ? 'visible' : 'hidden'}
            variants={{
              visible: {
                transition: {
                  delayChildren: 1.3,
                  staggerChildren: 0.1,
                },
              },
            }}
          >
            {/* Heading */}
            <motion.div
              variants={{
                hidden: {
                  opacity: 0,
                  y: 20,
                },
                visible: {
                  opacity: 1,
                  y: 0,
                },
              }}
              transition={{
                duration: 0.5,
                ease: 'easeOut',
              }}
            >
              <Heading size="large" textAlign="center">
                You&apos;re officially in!
              </Heading>
            </motion.div>

            {/* Description Text */}
            <motion.div
              variants={{
                hidden: {
                  opacity: 0,
                  y: 20,
                },
                visible: {
                  opacity: 1,
                  y: 0,
                },
              }}
              transition={{
                duration: 0.5,
                ease: 'easeOut',
              }}
            >
              <Text size="medium" textAlign="center" color="surface.text.gray.muted">
                Now relax while the formal checks happen. We&apos;re sending a little cheer your way
                in the meantime.
              </Text>
            </motion.div>

            {/* CTA Button */}
            <motion.div
              variants={{
                hidden: {
                  opacity: 0,
                  y: 20,
                },
                visible: {
                  opacity: 1,
                  y: 0,
                },
              }}
              transition={{
                duration: 0.5,
                ease: 'easeOut',
              }}
            >
              <Button variant="primary" size="large" isFullWidth>
                Lets! Get Started
              </Button>
            </motion.div>

            {/* Countdown Text */}
            <motion.div
              variants={{
                hidden: {
                  opacity: 0,
                  y: 20,
                },
                visible: {
                  opacity: 1,
                  y: 0,
                },
              }}
              transition={{
                duration: 0.5,
                ease: 'easeOut',
              }}
            >
              <Text size="small" textAlign="center" color="surface.text.gray.muted">
                Redirecting to your Razorpay home in 15 seconds
              </Text>
            </motion.div>
          </motion.div>
        </Box>
      </Box>
    </Box>
  );
};

/**
 * `RazorSense`'s `circleSlideUp` as today's success screen uses it: RazorSense 2.0's orb rises to the screen's own tick, which pops
 * in 1 s after `onLoad`, and hands over to it, with no badge or check of its own. `edgeFeather` applies only to `rippleWave`.
 */
export const RzpGlassSuccessAnimation = RzpGlassSuccessAnimationTemplate.bind({});

/**
 * RazorSense's success moment, `RazorSenseSuccess` (its orb is what `RazorSense`'s `circleSlideUp` draws), as the RazorSense system made it: a glass orb rises into place with a white
 * tick on it, then shrinks and fades as Blade's success badge pops in where it was, and the tick turns into the badge's check. Its
 * `label` (the controls: its text, and on or off) comes in under the badge as it pops in. It plays once when it mounts (Replay mounts
 * it again); `onSettle` as its tick lands, `onComplete` when it has played out. Light and dark are their own tunings: switch them in
 * the bar. With Show Badge off it has no badge of its own: the orb and its tick go, and the screen brings its own badge in at
 * `onSettle` (here, one the orb's size, as a card has it).
 */
export const Success: StoryFn<{
  label: string;
  hasLabel: boolean;
  orbSize: number;
  showBadge: boolean;
  playbackRate: number;
}> = ({ label, hasLabel, orbSize, showBadge, playbackRate }) => {
  const { colorScheme, setColorScheme } = useTheme();
  const [run, setRun] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isSettled, setIsSettled] = useState(false);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor="surface.background.gray.moderate"
    >
      <Box display="flex" gap="spacing.3" alignItems="center" padding="spacing.4">
        <Button
          size="small"
          variant="secondary"
          onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
        >
          {colorScheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
        <Button
          size="small"
          variant="secondary"
          onClick={() => {
            setIsComplete(false);
            setIsSettled(false);
            setRun((n) => n + 1);
          }}
        >
          Replay
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {isComplete
            ? 'onSettle fired · onComplete fired'
            : isSettled
            ? 'onSettle fired'
            : 'Playing'}
        </Text>
      </Box>
      <Box flex="1" display="flex" alignItems="center" justifyContent="center" overflow="hidden">
        <Box position="relative">
          <RazorSenseSuccess
            // (orbSize, showBadge and playbackRate are read as it starts playing: a new one plays it again)
            key={`${run} ${orbSize} ${showBadge} ${playbackRate}`}
            label={hasLabel ? label : undefined}
            orbSize={orbSize}
            showBadge={showBadge}
            playbackRate={playbackRate}
            onSettle={() => setIsSettled(true)}
            onComplete={() => setIsComplete(true)}
          />
          {/* (no badge of its own: the screen's, in at onSettle, the orb's size) */}
          {showBadge ? null : (
            <Box
              position="absolute"
              top="spacing.0"
              left="spacing.0"
              width="80px"
              height="80px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              pointerEvents="none"
            >
              <motion.div
                key={run}
                initial={{ scale: 0, opacity: 0 }}
                animate={isSettled ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
              >
                <Box
                  backgroundColor="feedback.background.positive.subtle"
                  borderRadius="max"
                  width={`${Math.round(80 * orbSize)}px`}
                  height={`${Math.round(80 * orbSize)}px`}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <CheckIcon
                    size={orbSize < 0.85 ? 'large' : 'xlarge'}
                    color="feedback.icon.positive.intense"
                  />
                </Box>
              </motion.div>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
};
Success.storyName = 'Success';
Success.args = {
  label: 'Payment received',
  hasLabel: true,
  orbSize: 1,
  showBadge: true,
  playbackRate: 1,
};
Success.argTypes = {
  label: { control: 'text', description: 'The text under the badge (`label`)' },
  hasLabel: { control: 'boolean', description: 'With a label, or the badge alone' },
  orbSize: {
    control: { type: 'range', min: 0.4, max: 1.5, step: 0.01 },
    description:
      "The orb's size once it's in place, x its tuned size (`orbSize`; the dashboard's all-clear card uses 0.47). It still rises in as big as tuned",
  },
  showBadge: {
    control: 'boolean',
    description:
      "Ends on Blade's badge (`showBadge`). Off: no badge, check or label of its own; the orb and its tick go, and the screen's own badge comes in at `onSettle` (the dashboard's all-clear card: off, with orbSize 0.47 and playbackRate 1.725)",
  },
  playbackRate: {
    control: { type: 'range', min: 0.5, max: 2, step: 0.025 },
    description:
      'How fast the whole piece plays, x its tuned pace (`playbackRate`), onSettle and onComplete with it (the dashboard’s all-clear card: 1.725)',
  },
};
Success.parameters = {
  controls: { include: ['label', 'hasLabel', 'orbSize', 'showBadge', 'playbackRate'] },
};

/**
 * `RazorSense` itself, `zoomed`, as existing screens use it: in a thinking band (at most 320 px tall and at least twice as wide) it
 * draws RazorSense 2.0's thinking glow, centred and feathered at the band's edges. A bigger box draws the background instead.
 */
/** text laid over the middle of its box */
const storyOverlayStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export const ZoomedThinkingBand: StoryFn<{ width: number; height: number }> = ({
  width,
  height,
}) => {
  const ground = useDarkGround();
  const [isPaused, setIsPaused] = useState(false);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor={ground ?? 'surface.background.gray.intense'}
    >
      <Box display="flex" gap="spacing.3" alignItems="center" padding="spacing.4">
        <Button size="small" variant="secondary" onClick={() => setIsPaused((v) => !v)}>
          {isPaused ? 'Play' : 'Pause'}
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {`<RazorSense preset="zoomed" /> in its ${width} x ${height} box`}
        </Text>
      </Box>
      <Box flex="1" display="flex" alignItems="center" justifyContent="center">
        <Box position="relative" width={`${width}px`} height={`${height}px`}>
          <RazorSenseComponent preset="zoomed" width="100%" height="100%" paused={isPaused} />
          <div style={storyOverlayStyle}>
            <Text size="large" weight="semibold" color="surface.text.gray.normal">
              Thinking...
            </Text>
          </div>
        </Box>
      </Box>
    </Box>
  );
};
ZoomedThinkingBand.storyName = 'Zoomed Thinking Band';
ZoomedThinkingBand.args = { width: 800, height: 250 };
ZoomedThinkingBand.argTypes = {
  width: { control: { type: 'range', min: 400, max: 1200, step: 10 } },
  height: {
    control: { type: 'range', min: 120, max: 600, step: 10 },
    description:
      'Up to 320 px (and at most half the width) is a thinking band; past that it draws the background',
  },
};
ZoomedThinkingBand.parameters = { controls: { include: ['width', 'height'] } };

/** the box's own edge, so the screen's box shows */
const screenBoxStyle = (w: number, h: number, isDark: boolean): React.CSSProperties => ({
  position: 'relative',
  width: `${w}px`,
  height: `${h}px`,
  overflow: 'hidden',
  outline: `1px solid ${isDark ? '#2A2C2F' : '#E2E4E8'}`,
});

/** where today's `circleSlideUp` puts the screen's tick in a box (its video, 1.61:1, cover-fitted; the tick at its middle, 45 % down) */
const circleTickIn = (w: number, h: number): [number, number] => {
  const videoW = Math.max(w, h * 1.61);
  return [w / 2, h / 2 - 0.05 * (videoW / 1.61)];
};

/**
 * `RazorSense` itself, `circleSlideUp`, as existing screens use it: the screen's own 80 px tick pops in 1 s after `onLoad`, and
 * RazorSense's orb rises to it and hands over to it, with no badge or check of its own. The boxes are the screens': GST's 500 x 800,
 * the Superior plan modal's 420 x 360 and UPI's 950 x 500.
 */
export const CircleSlideUp: StoryFn<{
  box: '500 x 800' | '420 x 360' | '950 x 500';
  isOrbSizeFromBox: boolean;
  orbSize: number;
}> = ({ box, isOrbSizeFromBox, orbSize }) => {
  const ground = useDarkGround();
  const isDark = ground !== undefined;
  const [w, h] = box.split(' x ').map(Number);
  const [run, setRun] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [x, y] = circleTickIn(w, h);
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor={ground ?? 'surface.background.gray.intense'}
    >
      <Box display="flex" gap="spacing.3" alignItems="center" padding="spacing.4">
        <Button
          size="small"
          variant="secondary"
          onClick={() => {
            setIsLoaded(false);
            setRun((n) => n + 1);
          }}
        >
          Replay
        </Button>
        <Text size="small" color="surface.text.gray.muted">
          {`<RazorSense preset="circleSlideUp"${
            isOrbSizeFromBox ? '' : ` orbSize={${orbSize}}`
          } /> in its ${w} x ${h} box; the tick is the screen's, 1 s after onLoad`}
        </Text>
      </Box>
      <Box flex="1" display="flex" alignItems="center" justifyContent="center">
        <div style={screenBoxStyle(w, h, isDark)} data-screen-box>
          <RazorSenseComponent
            // (its orb's size is read as it starts: a new one plays it again)
            key={`${run} ${box} ${isOrbSizeFromBox} ${orbSize}`}
            preset="circleSlideUp"
            width="100%"
            height="100%"
            orbSize={isOrbSizeFromBox ? undefined : orbSize}
            onLoad={() => setIsLoaded(true)}
          />
          <div style={{ position: 'absolute', left: x - 40, top: y - 40 }}>
            <motion.div
              key={`${run} ${box}`}
              initial={{ scale: 0, opacity: 0 }}
              animate={isLoaded ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
              transition={{ delay: isLoaded ? 1 : 0, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <Box
                backgroundColor="feedback.background.positive.subtle"
                borderRadius="max"
                width="80px"
                height="80px"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <CheckIcon size="xlarge" color="feedback.icon.positive.intense" />
              </Box>
            </motion.div>
          </div>
        </div>
      </Box>
    </Box>
  );
};
CircleSlideUp.storyName = 'Circle Slide Up';
CircleSlideUp.args = { box: '500 x 800', isOrbSizeFromBox: true, orbSize: 1 };
CircleSlideUp.argTypes = {
  box: {
    control: 'radio',
    options: ['500 x 800', '420 x 360', '950 x 500'],
    description: "The screen's box: GST's, the Superior plan modal's, UPI's",
  },
  isOrbSizeFromBox: {
    control: 'boolean',
    description:
      "The orb's size from its box, as today's circle grows and shrinks with it (`orbSize` unset). Off: the size below",
  },
  orbSize: {
    control: { type: 'range', min: 0.4, max: 1.5, step: 0.05 },
    description:
      "The orb's size when the screen sets it (`orbSize`, as RazorSenseSuccess's: 1 its approved size), in place of the box's",
    if: { arg: 'isOrbSizeFromBox', truthy: false },
  },
};
CircleSlideUp.parameters = { controls: { include: ['box', 'isOrbSizeFromBox', 'orbSize'] } };

const motionGStyle = {
  originX: '12px',
  originY: '12px',
} as React.CSSProperties;

const RayRotate = ({ isRunning = true }: { isRunning?: boolean }) => {
  return (
    <motion.g
      animate={isRunning ? 'start' : 'end'}
      variants={{
        start: {
          rotate: [0, 90],
          transition: {
            duration: 0.7,
            delay: 0.4,
            repeatDelay: 1.1,
            repeat: Infinity,
            repeatType: 'loop',
            ease: 'easeInOut',
          },
        },
        end: {
          rotate: 90,
          transition: { type: 'spring', stiffness: 300, damping: 40 },
        },
      }}
      initial="start"
      style={motionGStyle}
    >
      <path
        d="M3 3H7.5H9.74999L12 12L14.25 3H16.5H21V7.5V9.75L12 12L21 14.25V16.5V21H16.5H14.25L12 12L9.74999 21H7.5H3V16.5V14.25L12 12L3 9.75V7.5V3Z"
        fill="white"
      />
    </motion.g>
  );
};

const RippleWaveAnimationTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  const ground = useDarkGround();
  const [assetsPreloaded, setAssetsPreloaded] = useState(false);
  const [isRayAnimationRunning, setIsRayAnimationRunning] = useState(false);

  useEffect(() => {
    preloadRazorSenseAssets('rippleWave')
      .then(() => {
        setAssetsPreloaded(true);
        requestAnimationFrame(() => {
          setIsRayAnimationRunning(true);
        });
      })
      .catch((error) => {
        console.error('Failed to preload assets:', error);
      });
  }, []);

  if (!assetsPreloaded) {
    return <div>Loading...</div>;
  }

  return (
    <>
      <Button onClick={() => setIsRayAnimationRunning(!isRayAnimationRunning)}>
        {isRayAnimationRunning ? 'Stop Animation' : 'Start Animation'}
      </Button>
      <Box display="flex" flexDirection="column" height="100vh">
        {/* Main area: shader + floating gradient editor panel */}
        <Box
          flex="1"
          position="relative"
          backgroundColor={ground ?? 'surface.background.gray.intense'}
          overflow="hidden"
          width="100%"
          height="100%"
        >
          {/* Canvas — fills the entire main area */}
          <Box
            width="100%"
            height="100%"
            position="absolute"
            top="-40px"
            left="0px"
            right="0px"
            bottom="0px"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isRayAnimationRunning ? 1 : 0 }}
              transition={{
                duration: 0.5,
                ease: 'easeInOut',
              }}
              style={{
                width: '100%',
                height: '100%',
              }}
            >
              <RazorSenseComponent width="100%" height="100%" preset="rippleWave" />
            </motion.div>
          </Box>
          <RazorSenseGradient
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}
            size={50}
            viewBox="0 0 24 24"
            origin={[0.5, 0.5]}
          >
            <RayRotate isRunning={isRayAnimationRunning} />
          </RazorSenseGradient>
        </Box>
      </Box>
    </>
  );
};

export const RippleWaveAnimation = RippleWaveAnimationTemplate.bind({});

// ---------------------------------------------------------------------------
// Onboarding Playback Controls Story
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// usePhaseControl — generic hook for sequencing animation phases
// ---------------------------------------------------------------------------

type PhaseConfig = {
  zoom: number;
  panX: number;
  panY: number;
  paused: boolean;
  playbackRate: number;
  edgeFeather: [number, number, number, number];
  startTime: number;
  endTime: number;
  /** When set, the video plays from startTime and auto-pauses once it reaches this video time. */
  pauseAfterVideoTime?: number;
};

type PhaseDefinition<P extends string> = {
  key: P;
  label: string;
  description: string;
};

type UsePhaseControlOptions<P extends string> = {
  phases: PhaseDefinition<P>[];
  config: Record<P, PhaseConfig>;
  initialPhase: P;
  lerpSpeed?: number;
};

type UsePhaseControlReturn<P extends string> = {
  currentPhase: P;
  setCurrentPhase: (phase: P) => void;
  goToNextPhase: () => void;
  phaseConfig: PhaseConfig;
  effectivePaused: boolean;
  animValues: { zoom: number; panX: number; panY: number };
  phases: PhaseDefinition<P>[];
};

function usePhaseControl<P extends string>({
  phases,
  config,
  initialPhase,
  lerpSpeed = 0.05,
}: UsePhaseControlOptions<P>): UsePhaseControlReturn<P> {
  const [currentPhase, setCurrentPhase] = useState<P>(initialPhase);
  const [effectivePaused, setEffectivePaused] = useState(false);
  const [animValues, setAnimValues] = useState({ zoom: 1.0, panX: 0, panY: 0 });
  const animRef = useRef({ zoom: 1.0, panX: 0, panY: 0 });

  const phaseConfig = config[currentPhase];

  const goToNextPhase = (): void => {
    setCurrentPhase((prev) => {
      const idx = phases.findIndex((p) => p.key === prev);
      return phases[(idx + 1) % phases.length].key;
    });
  };

  // Handle pause logic — auto-pause when pauseAfterVideoTime is set
  useEffect(() => {
    const cfg = config[currentPhase];
    if (cfg.pauseAfterVideoTime !== undefined) {
      setEffectivePaused(false);
      const travelTime = cfg.pauseAfterVideoTime - cfg.startTime;
      const delay = (travelTime / cfg.playbackRate) * 1000;
      const timer = setTimeout(() => setEffectivePaused(true), delay);
      return () => clearTimeout(timer);
    }
    setEffectivePaused(cfg.paused);
    return undefined;
  }, [currentPhase, config]);

  // Smoothly interpolate zoom & pan via lerp on every phase change
  useEffect(() => {
    const target = config[currentPhase];
    let running = true;
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
    const isClose = (a: number, b: number): boolean => Math.abs(a - b) < 0.002;

    const tick = (): void => {
      if (!running) return;
      const cur = animRef.current;
      const next = {
        zoom: lerp(cur.zoom, target.zoom, lerpSpeed),
        panX: lerp(cur.panX, target.panX, lerpSpeed),
        panY: lerp(cur.panY, target.panY, lerpSpeed),
      };
      const converged =
        isClose(next.zoom, target.zoom) &&
        isClose(next.panX, target.panX) &&
        isClose(next.panY, target.panY);
      // eslint-disable-next-line prettier/prettier
      const result = converged ? { zoom: target.zoom, panX: target.panX, panY: target.panY } : next;

      animRef.current = result;
      setAnimValues(result);
      if (!converged) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
    return () => {
      running = false;
    };
  }, [currentPhase, config, lerpSpeed]);

  return {
    currentPhase,
    setCurrentPhase,
    goToNextPhase,
    phaseConfig,
    effectivePaused,
    animValues,
    phases,
  };
}

// ---------------------------------------------------------------------------
// Onboarding Playback Controls Story
// ---------------------------------------------------------------------------

type OnboardingPhase = 'loading' | 'stop' | 'zoomIn' | 'zoomOut';

const ONBOARDING_PHASES: PhaseDefinition<OnboardingPhase>[] = [
  {
    key: 'loading',
    label: 'Phase 1: Loading Loop',
    description: 'Small initial animation loops continuously',
  },
  {
    key: 'stop',
    label: 'Phase 2: Resume & Stop',
    description: 'Animation plays forward until video time ~8s, then pauses',
  },
  {
    key: 'zoomIn',
    label: 'Phase 3: Zoom In',
    description: 'Camera zooms into the paused effect',
  },
  {
    key: 'zoomOut',
    label: 'Phase 4: Zoom Out',
    description: 'Camera pulls back out',
  },
];

const ONBOARDING_PHASE_CONFIG: Record<OnboardingPhase, PhaseConfig> = {
  loading: {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    paused: false,
    playbackRate: 1.0,
    edgeFeather: [0, 0, 0, 0],
    startTime: 0,
    endTime: 3,
  },
  stop: {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    paused: false,
    playbackRate: 1.5,
    edgeFeather: [0, 0, 0, 0],
    startTime: 2,
    endTime: 14,
    pauseAfterVideoTime: 8,
  },
  zoomIn: {
    zoom: 2.5,
    panX: 0,
    panY: -0.15,
    paused: true,
    playbackRate: 1.0,
    edgeFeather: [0.15, 0.15, 0.15, 0.15],
    startTime: 0,
    endTime: 14,
  },
  zoomOut: {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    paused: true,
    playbackRate: 1.0,
    edgeFeather: [0, 0, 0, 0],
    startTime: 0,
    endTime: 14,
  },
};

const OnboardingPlaybackControlsTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  const ground = useDarkGround();
  const [assetsPreloaded, setAssetsPreloaded] = useState(false);
  const {
    currentPhase,
    setCurrentPhase,
    goToNextPhase,
    phaseConfig,
    effectivePaused,
    animValues,
    phases,
  } = usePhaseControl({
    phases: ONBOARDING_PHASES,
    config: ONBOARDING_PHASE_CONFIG,
    initialPhase: 'loading',
  });

  useEffect(() => {
    preloadRazorSenseAssets('default')
      .then(() => setAssetsPreloaded(true))
      .catch(console.error);
  }, []);

  if (!assetsPreloaded) {
    return <div>Loading assets...</div>;
  }

  return (
    <Box
      display="flex"
      flexDirection="column"
      height="100vh"
      margin="-40px"
      backgroundColor={ground}
    >
      {/* Phase Controls */}
      <Box
        padding="spacing.5"
        display="flex"
        gap="spacing.4"
        alignItems="center"
        backgroundColor="surface.background.gray.moderate"
      >
        <Button variant="secondary" size="medium" onClick={goToNextPhase}>
          Go to next phase
        </Button>
        <Box display="flex" gap="spacing.3" alignItems="center">
          {phases.map(({ key, label }) => (
            <Button
              key={key}
              variant={currentPhase === key ? 'primary' : 'tertiary'}
              size="small"
              onClick={() => setCurrentPhase(key)}
            >
              {label}
            </Button>
          ))}
        </Box>
        <Text size="medium" color="surface.text.gray.muted" marginLeft="auto">
          {phases.find((p) => p.key === currentPhase)?.description}
        </Text>
      </Box>
      <Box
        paddingX="spacing.5"
        paddingBottom="spacing.4"
        backgroundColor="surface.background.gray.moderate"
      >
        <Text size="small" color="surface.text.gray.muted">
          These phases set startTime, endTime, playbackRate, zoom, panX, panY and edgeFeather, which
          now apply only to &quot;rippleWave&quot;. Here, with &quot;default&quot;, they change
          nothing but paused. For a looping loader, use RazorSenseLoader (the Loader story).
        </Text>
      </Box>

      {/* RazorSense Display */}
      <Box
        flex="1"
        position="relative"
        overflow="hidden"
        backgroundColor="surface.background.gray.intense"
      >
        <RazorSenseComponent
          width="100%"
          height="100%"
          preset="default"
          paused={effectivePaused}
          playbackRate={phaseConfig.playbackRate}
          zoom={animValues.zoom}
          panX={animValues.panX}
          panY={animValues.panY}
          edgeFeather={phaseConfig.edgeFeather}
          startTime={phaseConfig.startTime}
          endTime={phaseConfig.endTime}
          lightStartFrame={currentPhase === 'stop' ? 0 : 140}
        />
      </Box>
    </Box>
  );
};

export const OnboardingPlaybackControls = OnboardingPlaybackControlsTemplate.bind({});

// ---------------------------------------------------------------------------
// RazorSenseGradient Examples
// ---------------------------------------------------------------------------

const RazorSenseGradientBasicTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  const origins: Array<{ origin: [number, number]; label: string }> = [
    { origin: [0, 0], label: 'Top-Left [0,0]' },
    { origin: [0.5, 0], label: 'Top-Center [0.5,0]' },
    { origin: [1, 0], label: 'Top-Right [1,0]' },
    { origin: [0, 0.5], label: 'Middle-Left [0,0.5]' },
    { origin: [1, 0.5], label: 'Middle-Right [1,0.5]' },
  ];

  return (
    <Box padding="spacing.8">
      <Heading size="large" marginBottom="spacing.6">
        RazorSenseGradient - Basic Examples
      </Heading>
      <Text marginBottom="spacing.6" color="surface.text.gray.muted">
        RazorSenseGradient renders an animated WebGL gradient clipped to any SVG shape you pass as
        children. Use fill=&quot;white&quot; for the visible area.
      </Text>

      <Heading size="medium" marginBottom="spacing.4">
        Shapes
      </Heading>
      <Box
        display="flex"
        gap="spacing.8"
        flexWrap="wrap"
        alignItems="center"
        marginBottom="spacing.8"
      >
        {/* Rounded Rect */}
        <Box display="flex" flexDirection="column" alignItems="center" gap="spacing.3">
          <RazorSenseGradient size={100} viewBox="0 0 24 24" origin={[0.5, 0.5]}>
            <rect x="2" y="2" width="20" height="20" rx="2" fill="white" />
          </RazorSenseGradient>
          <Text size="small" color="surface.text.gray.muted">
            Rounded Rect
          </Text>
        </Box>

        {/* Heart Shape */}
        <Box display="flex" flexDirection="column" alignItems="center" gap="spacing.3">
          <RazorSenseGradient size={100} viewBox="0 0 24 24" origin={[0.5, 0.5]}>
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="white"
            />
          </RazorSenseGradient>
          <Text size="small" color="surface.text.gray.muted">
            Heart
          </Text>
        </Box>

        {/* Razorpay */}
        <Box display="flex" flexDirection="column" alignItems="center" gap="spacing.3">
          <RazorSenseGradient size={100} viewBox="0 0 20 20" origin={[0.5, 0.2]}>
            <RazorpayIcon color="surface.icon.staticWhite.normal" size="large" />
          </RazorSenseGradient>
          <Text size="small" color="surface.text.gray.muted">
            Razorpay
          </Text>
        </Box>
      </Box>

      <Heading size="medium" marginBottom="spacing.4">
        Sizes
      </Heading>
      <Text marginBottom="spacing.4" color="surface.text.gray.muted">
        The size prop controls the side length of the square canvas in CSS pixels.
      </Text>
      <Box
        display="flex"
        gap="spacing.8"
        flexWrap="wrap"
        alignItems="flex-end"
        marginBottom="spacing.8"
      >
        {[40, 60, 80, 120].map((s) => (
          <Box key={s} display="flex" flexDirection="column" alignItems="center" gap="spacing.3">
            <RazorSenseGradient size={s} viewBox="0 0 24 24" origin={[0.5, 0.5]}>
              <path
                d="M3 3H7.5H9.74999L12 12L14.25 3H16.5H21V7.5V9.75L12 12L21 14.25V16.5V21H16.5H14.25L12 12L9.74999 21H7.5H3V16.5V14.25L12 12L3 9.75V7.5V3Z"
                fill="white"
              />
            </RazorSenseGradient>
            <Text size="small" color="surface.text.gray.muted">
              {s}px
            </Text>
          </Box>
        ))}
      </Box>

      <Heading size="medium" marginBottom="spacing.4">
        Gradient Origins
      </Heading>
      <Text marginBottom="spacing.4" color="surface.text.gray.muted">
        The origin prop controls where the radial gradient originates. [0,0] is top-left, [0.5,0.5]
        is center, [1,1] is bottom-right.
      </Text>
      <Box display="flex" gap="spacing.6" flexWrap="wrap">
        {origins.map(({ origin, label }) => (
          <Box
            key={label}
            display="flex"
            flexDirection="column"
            alignItems="center"
            gap="spacing.3"
          >
            <RazorSenseGradient size={80} viewBox="0 0 24 24" origin={origin}>
              <rect x="2" y="2" width="20" height="20" rx="2" fill="white" />
            </RazorSenseGradient>
            <Text size="xsmall" color="surface.text.gray.muted">
              {label}
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export const RazorSenseGradientBasic = RazorSenseGradientBasicTemplate.bind({});

const RazorSenseGradientPropsTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  return (
    <Box padding="spacing.8" maxWidth="800px">
      <Heading size="xlarge" marginBottom="spacing.6">
        RazorSenseGradient Props
      </Heading>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Component Props
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">children</Text> - SVG elements that define the mask shape. Use
              fill=&quot;white&quot; for visible areas. Supports motion.* variants from
              framer-motion.
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">size</Text> - Side length of the square canvas in CSS pixels
              (default: 200)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">viewBox</Text> - SVG viewBox for the mask coordinate space.
              Match this to your path&apos;s native coordinate system (default: &quot;0 0 24
              24&quot;)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">origin</Text> - Origin of the radial gradient in UV space as
              [x, y] tuple. [0,0]=top-left, [0.5,0.5]=center, [1,1]=bottom-right (default: [0.5,
              0.0])
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">className</Text> - CSS class name for the container
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              <Text weight="semibold">style</Text> - Inline styles for the container
            </ListItemText>
          </ListItem>
        </List>
      </Box>

      <Box marginBottom="spacing.8">
        <Heading size="medium" marginBottom="spacing.4">
          Usage Notes
        </Heading>
        <List>
          <ListItem>
            <ListItemText>
              Children must be valid SVG elements (path, circle, rect, g, text, etc.)
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              Use fill=&quot;white&quot; on shapes for them to be visible through the gradient
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              For animations, use framer-motion&apos;s SVG variants: motion.path, motion.g,
              motion.circle, etc.
            </ListItemText>
          </ListItem>
          <ListItem>
            <ListItemText>
              The gradient uses WebGL canvas internally - ensure browser compatibility
            </ListItemText>
          </ListItem>
        </List>
      </Box>
    </Box>
  );
};

export const RazorSenseGradientProps = RazorSenseGradientPropsTemplate.bind({});

// ---------------------------------------------------------------------------
// Tweakpane Playground Story
// ---------------------------------------------------------------------------

type TweakpaneControls = {
  preset: 'default' | 'zoomed' | 'bottomWave' | 'rippleWave' | 'circleSlideUp';
  paused: boolean;
  startTime: number;
  endTime: number;
  playbackRate: number;
  animateLightIndependently: boolean;
  enableDisplacement: boolean;
  enableColorama: boolean;
  enableBloom: boolean;
  enableLightSweep: boolean;
  enableCenterElement: boolean;
  zoom: number;
  panX: number;
  panY: number;
  edgeFeatherTop: number;
  edgeFeatherRight: number;
  edgeFeatherBottom: number;
  edgeFeatherLeft: number;
  gradientMapBlend: number;
  cycleRepetitions: number;
  cycleSpeed: number;
  modifyGamma: number;
  inputMin: number;
  inputMax: number;
  phaseShift: number;
  posterizeLevels: number;
  blendWithOriginal: number;
  numSegments: number;
  slitAngle: number;
  displacementX: number;
  displacementY: number;
  lightIntensity: number;
  lightStartFrame: number;
  ccBlackPoint: number;
  ccWhitePoint: number;
  ccGamma: number;
  ccMidtoneGamma: number;
  ccContrast: number;
  centerAnimDuration: number;
  animateCycleReps: boolean;
  cycleRepetitionsStart: number;
  cycleRepetitionsEnd: number;
  cycleRepetitionsStartFrame: number;
  cycleRepetitionsDuration: number;
  aspectRatio: number;
  bgColorR: number;
  bgColorG: number;
  bgColorB: number;
};

const DEFAULT_CONTROLS: TweakpaneControls = {
  preset: 'default',
  paused: false,
  startTime: 0,
  endTime: 14,
  playbackRate: 1.0,
  animateLightIndependently: false,
  enableDisplacement: true,
  enableColorama: true,
  enableBloom: true,
  enableLightSweep: true,
  enableCenterElement: true,
  zoom: 1.0,
  panX: 0.0,
  panY: 0.0,
  edgeFeatherTop: 0,
  edgeFeatherRight: 0,
  edgeFeatherBottom: 0,
  edgeFeatherLeft: 0,
  gradientMapBlend: 0.0,
  cycleRepetitions: 1.0,
  cycleSpeed: 0.0,
  modifyGamma: 1.05,
  inputMin: 0.0,
  inputMax: 1.0,
  phaseShift: 0.0,
  posterizeLevels: 0.0,
  blendWithOriginal: 0.0,
  numSegments: 45.0,
  slitAngle: 0.15,
  displacementX: -12.0,
  displacementY: -20.0,
  lightIntensity: 0.2,
  lightStartFrame: 140,
  ccBlackPoint: 0.0,
  ccWhitePoint: 0.9,
  ccGamma: 1.2,
  ccMidtoneGamma: 1.2,
  ccContrast: 0.0,
  centerAnimDuration: 6.0,
  animateCycleReps: true,
  cycleRepetitionsStart: 1.0,
  cycleRepetitionsEnd: 1.15,
  cycleRepetitionsStartFrame: 0,
  cycleRepetitionsDuration: 140,
  aspectRatio: 1.5,
  bgColorR: -1,
  bgColorG: -1,
  bgColorB: -1,
};

const TweakpanePlaygroundTemplate: StoryFn<typeof RazorSenseComponent> = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const paneRef = useRef<any>(null);
  const controlsRef = useRef<TweakpaneControls>({ ...DEFAULT_CONTROLS });
  const [controls, setControls] = useState<TweakpaneControls>({ ...DEFAULT_CONTROLS });
  const [paneLoaded, setPaneLoaded] = useState(false);
  const [gradientCanvas, setGradientCanvas] = useState<HTMLCanvasElement | null>(null);

  const handleGradientChange = useCallback((canvas: HTMLCanvasElement) => {
    setGradientCanvas(canvas);
  }, []);

  useEffect(() => {
    const initPane = async (): Promise<void> => {
      const { Pane } = await import('tweakpane');

      if (!containerRef.current || paneRef.current) return;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pane: any = new Pane({
        container: containerRef.current,
        title: 'RazorSense Controls',
      });
      paneRef.current = pane;

      // Preset
      const presetFolder = pane.addFolder({ title: 'Preset', expanded: true });
      presetFolder.addBinding(controlsRef.current, 'preset', {
        options: {
          default: 'default',
          zoomed: 'zoomed',
          bottomWave: 'bottomWave',
          rippleWave: 'rippleWave',
          circleSlideUp: 'circleSlideUp',
        },
      });

      // Playback Controls
      const playbackFolder = pane.addFolder({ title: 'Playback', expanded: true });
      playbackFolder.addBinding(controlsRef.current, 'paused');
      playbackFolder.addBinding(controlsRef.current, 'startTime', { min: 0, max: 14, step: 0.1 });
      playbackFolder.addBinding(controlsRef.current, 'endTime', { min: 0, max: 14, step: 0.1 });
      playbackFolder.addBinding(controlsRef.current, 'playbackRate', {
        min: 0.1,
        max: 3,
        step: 0.1,
      });
      playbackFolder.addBinding(controlsRef.current, 'animateLightIndependently');

      // Effect Toggles
      const effectsFolder = pane.addFolder({ title: 'Effect Toggles', expanded: true });
      effectsFolder.addBinding(controlsRef.current, 'enableDisplacement');
      effectsFolder.addBinding(controlsRef.current, 'enableColorama');
      effectsFolder.addBinding(controlsRef.current, 'enableBloom');
      effectsFolder.addBinding(controlsRef.current, 'enableLightSweep');
      effectsFolder.addBinding(controlsRef.current, 'enableCenterElement');

      // Zoom & Pan
      const zoomFolder = pane.addFolder({ title: 'Zoom & Pan', expanded: false });
      zoomFolder.addBinding(controlsRef.current, 'zoom', { min: 0.5, max: 10, step: 0.1 });
      zoomFolder.addBinding(controlsRef.current, 'panX', { min: -1, max: 1, step: 0.01 });
      zoomFolder.addBinding(controlsRef.current, 'panY', { min: -1, max: 1, step: 0.01 });
      zoomFolder.addBinding(controlsRef.current, 'edgeFeatherTop', {
        min: 0,
        max: 5,
        step: 0.1,
        label: 'feather top',
      });
      zoomFolder.addBinding(controlsRef.current, 'edgeFeatherRight', {
        min: 0,
        max: 5,
        step: 0.1,
        label: 'feather right',
      });
      zoomFolder.addBinding(controlsRef.current, 'edgeFeatherBottom', {
        min: 0,
        max: 5,
        step: 0.1,
        label: 'feather bottom',
      });
      zoomFolder.addBinding(controlsRef.current, 'edgeFeatherLeft', {
        min: 0,
        max: 5,
        step: 0.1,
        label: 'feather left',
      });

      // Colorama
      const coloramaFolder = pane.addFolder({ title: 'Colorama', expanded: false });
      coloramaFolder.addBinding(controlsRef.current, 'gradientMapBlend', {
        min: 0,
        max: 1,
        step: 0.01,
      });
      coloramaFolder.addBinding(controlsRef.current, 'cycleRepetitions', {
        min: 0.1,
        max: 5,
        step: 0.01,
      });
      coloramaFolder.addBinding(controlsRef.current, 'cycleSpeed', { min: 0, max: 2, step: 0.01 });
      coloramaFolder.addBinding(controlsRef.current, 'modifyGamma', {
        min: 0.1,
        max: 3,
        step: 0.01,
      });
      coloramaFolder.addBinding(controlsRef.current, 'inputMin', { min: 0, max: 1, step: 0.01 });
      coloramaFolder.addBinding(controlsRef.current, 'inputMax', { min: 0, max: 1, step: 0.01 });
      coloramaFolder.addBinding(controlsRef.current, 'phaseShift', { min: 0, max: 1, step: 0.01 });
      coloramaFolder.addBinding(controlsRef.current, 'posterizeLevels', {
        min: 0,
        max: 32,
        step: 1,
      });
      coloramaFolder.addBinding(controlsRef.current, 'blendWithOriginal', {
        min: 0,
        max: 1,
        step: 0.01,
      });

      // Displacement
      const displacementFolder = pane.addFolder({ title: 'Displacement', expanded: false });
      displacementFolder.addBinding(controlsRef.current, 'numSegments', {
        min: 1,
        max: 100,
        step: 1,
      });
      displacementFolder.addBinding(controlsRef.current, 'slitAngle', {
        min: -Math.PI,
        max: Math.PI,
        step: 0.01,
      });
      displacementFolder.addBinding(controlsRef.current, 'displacementX', {
        min: -50,
        max: 50,
        step: 0.5,
      });
      displacementFolder.addBinding(controlsRef.current, 'displacementY', {
        min: -50,
        max: 50,
        step: 0.5,
      });

      // Light & Color Correction
      const lightFolder = pane.addFolder({ title: 'Light & Color Correction', expanded: false });
      lightFolder.addBinding(controlsRef.current, 'lightIntensity', { min: 0, max: 1, step: 0.01 });
      lightFolder.addBinding(controlsRef.current, 'lightStartFrame', { min: 0, max: 500, step: 1 });
      lightFolder.addBinding(controlsRef.current, 'ccBlackPoint', { min: 0, max: 1, step: 0.01 });
      lightFolder.addBinding(controlsRef.current, 'ccWhitePoint', { min: 0, max: 1, step: 0.01 });
      lightFolder.addBinding(controlsRef.current, 'ccGamma', { min: 0.1, max: 3, step: 0.01 });
      lightFolder.addBinding(controlsRef.current, 'ccMidtoneGamma', {
        min: 0.1,
        max: 3,
        step: 0.01,
      });
      lightFolder.addBinding(controlsRef.current, 'ccContrast', { min: -1, max: 1, step: 0.01 });

      // Center Element
      const centerFolder = pane.addFolder({ title: 'Center Element', expanded: false });
      centerFolder.addBinding(controlsRef.current, 'centerAnimDuration', {
        min: 1,
        max: 20,
        step: 0.1,
      });

      // Cycle Animation
      const cycleAnimFolder = pane.addFolder({ title: 'Cycle Animation', expanded: false });
      cycleAnimFolder.addBinding(controlsRef.current, 'animateCycleReps');
      cycleAnimFolder.addBinding(controlsRef.current, 'cycleRepetitionsStart', {
        min: 0.1,
        max: 5,
        step: 0.01,
      });
      cycleAnimFolder.addBinding(controlsRef.current, 'cycleRepetitionsEnd', {
        min: 0.1,
        max: 5,
        step: 0.01,
      });
      cycleAnimFolder.addBinding(controlsRef.current, 'cycleRepetitionsStartFrame', {
        min: 0,
        max: 500,
        step: 1,
      });
      cycleAnimFolder.addBinding(controlsRef.current, 'cycleRepetitionsDuration', {
        min: 1,
        max: 500,
        step: 1,
      });

      // Canvas
      const canvasFolder = pane.addFolder({ title: 'Canvas', expanded: false });
      canvasFolder.addBinding(controlsRef.current, 'aspectRatio', { min: 0.5, max: 3, step: 0.01 });

      // Background Color
      const bgFolder = pane.addFolder({ title: 'Background Color', expanded: false });
      bgFolder.addBinding(controlsRef.current, 'bgColorR', {
        min: -1,
        max: 1,
        step: 0.01,
        label: 'R (-1 = disabled)',
      });
      bgFolder.addBinding(controlsRef.current, 'bgColorG', {
        min: -1,
        max: 1,
        step: 0.01,
        label: 'G',
      });
      bgFolder.addBinding(controlsRef.current, 'bgColorB', {
        min: -1,
        max: 1,
        step: 0.01,
        label: 'B',
      });

      pane.on('change', () => {
        setControls({ ...controlsRef.current });
      });

      setPaneLoaded(true);
    };

    void initPane();

    return () => {
      if (paneRef.current) {
        paneRef.current.dispose();
        paneRef.current = null;
      }
    };
  }, []);

  const edgeFeather: [number, number, number, number] = [
    controls.edgeFeatherTop,
    controls.edgeFeatherRight,
    controls.edgeFeatherBottom,
    controls.edgeFeatherLeft,
  ];

  const backgroundColor: [number, number, number] | undefined =
    controls.bgColorR >= 0 ? [controls.bgColorR, controls.bgColorG, controls.bgColorB] : undefined;

  return (
    <Box display="flex" height="100vh" margin="-32px">
      {/* Gradient Editor Panel - Left */}
      <Box
        position="fixed"
        top="16px"
        left="16px"
        zIndex={1000}
        width="360px"
        maxHeight="calc(100vh - 32px)"
        overflow="auto"
      >
        <GradientEditor onChange={handleGradientChange} />
      </Box>

      {/* Tweakpane Panel - Right */}
      <Box
        ref={containerRef}
        position="fixed"
        top="16px"
        right="16px"
        zIndex={1000}
        width="300px"
      />

      {/* What still takes effect */}
      <Box
        position="fixed"
        bottom="16px"
        left="392px"
        zIndex={1000}
        maxWidth="480px"
        padding="spacing.4"
        backgroundColor="surface.background.gray.moderate"
        borderRadius="medium"
      >
        <Text size="small" color="surface.text.gray.muted">
          The gradient editor and the shader controls now apply only to &quot;rippleWave&quot;. The
          other presets draw with RazorSense 2.0 and take only Preset and Paused from here.
        </Text>
      </Box>

      {/* Loading State */}
      {!paneLoaded && (
        <Box
          position="fixed"
          top="16px"
          right="16px"
          zIndex={1000}
          padding="spacing.4"
          backgroundColor="surface.background.gray.moderate"
          borderRadius="medium"
        >
          <Text>Loading controls...</Text>
        </Box>
      )}

      {/* RazorSense Display */}
      <Box flex="1" position="relative" backgroundColor="surface.background.gray.intense">
        <RazorSenseComponent
          width="100%"
          height="100%"
          preset={controls.preset}
          gradientMapCanvas={gradientCanvas}
          paused={controls.paused}
          startTime={controls.startTime}
          endTime={controls.endTime}
          playbackRate={controls.playbackRate}
          animateLightIndependently={controls.animateLightIndependently}
          enableDisplacement={controls.enableDisplacement}
          enableColorama={controls.enableColorama}
          enableBloom={controls.enableBloom}
          enableLightSweep={controls.enableLightSweep}
          enableCenterElement={controls.enableCenterElement}
          zoom={controls.zoom}
          panX={controls.panX}
          panY={controls.panY}
          edgeFeather={edgeFeather}
          gradientMapBlend={controls.gradientMapBlend}
          cycleRepetitions={controls.cycleRepetitions}
          cycleSpeed={controls.cycleSpeed}
          modifyGamma={controls.modifyGamma}
          inputMin={controls.inputMin}
          inputMax={controls.inputMax}
          phaseShift={controls.phaseShift}
          posterizeLevels={controls.posterizeLevels}
          blendWithOriginal={controls.blendWithOriginal}
          numSegments={controls.numSegments}
          slitAngle={controls.slitAngle}
          displacementX={controls.displacementX}
          displacementY={controls.displacementY}
          lightIntensity={controls.lightIntensity}
          lightStartFrame={controls.lightStartFrame}
          ccBlackPoint={controls.ccBlackPoint}
          ccWhitePoint={controls.ccWhitePoint}
          ccGamma={controls.ccGamma}
          ccMidtoneGamma={controls.ccMidtoneGamma}
          ccContrast={controls.ccContrast}
          centerAnimDuration={controls.centerAnimDuration}
          animateCycleReps={controls.animateCycleReps}
          cycleRepetitionsStart={controls.cycleRepetitionsStart}
          cycleRepetitionsEnd={controls.cycleRepetitionsEnd}
          cycleRepetitionsStartFrame={controls.cycleRepetitionsStartFrame}
          cycleRepetitionsDuration={controls.cycleRepetitionsDuration}
          aspectRatio={controls.aspectRatio}
          backgroundColor={backgroundColor}
        />
      </Box>
    </Box>
  );
};

export const TweakpanePlayground = TweakpanePlaygroundTemplate.bind({});
TweakpanePlayground.storyName = 'Tweakpane Playground';

// ---------------------------------------------------------------------------
// Login Page Story
// ---------------------------------------------------------------------------

/** today's login page's form (its right panel) */
const LoginForm = (): ReactElement => {
  const [email, setEmail] = useState('');
  return (
    <Box
      width={{ base: '100%', m: '480px' }}
      minWidth={{ m: '480px' }}
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      padding="spacing.10"
      backgroundColor="surface.background.gray.intense"
    >
      <Box width="100%" maxWidth="360px">
        {/* Logo */}
        <Box marginBottom="spacing.8">
          <RazorpayIcon size="xlarge" color="interactive.icon.primary.normal" />
        </Box>

        {/* Heading */}
        <Heading size="large" marginBottom="spacing.3">
          Get started with your email or phone number
        </Heading>

        {/* Email/Phone Input */}
        <Box marginTop="spacing.8" marginBottom="spacing.6">
          <TextInput
            label=""
            placeholder="Enter email or mobile"
            value={email}
            onChange={({ value }) => setEmail(value ?? '')}
          />
        </Box>

        {/* Continue Button */}
        <Button variant="primary" size="large" isFullWidth>
          Continue
        </Button>

        {/* Divider */}
        <Box display="flex" alignItems="center" gap="spacing.4" marginY="spacing.6">
          <Divider />
          <Text size="small" color="surface.text.gray.muted">
            or continue with email
          </Text>
          <Divider />
        </Box>

        {/* Google Sign In */}
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          padding="spacing.4"
          borderRadius="medium"
          borderWidth="thin"
          borderColor="surface.border.gray.muted"
        >
          <Box display="flex" alignItems="center" gap="spacing.3">
            <Box
              width="24px"
              height="24px"
              borderRadius="max"
              backgroundColor="feedback.background.information.subtle"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Text size="small" weight="semibold">
                N
              </Text>
            </Box>
            <Box>
              <Text size="medium" weight="medium">
                Continue as Niharika
              </Text>
              <Text size="small" color="surface.text.gray.muted">
                niharika@example.com
              </Text>
            </Box>
          </Box>
          <Text size="large" color="feedback.text.information.intense">
            G
          </Text>
        </Box>

        {/* Terms */}
        <Box marginTop="spacing.8">
          <Text size="small" color="surface.text.gray.muted" textAlign="center">
            By continuing you agree to our <Link href="#">privacy policy</Link> and{' '}
            <Link href="#">terms of use</Link>
          </Text>
        </Box>
      </Box>
    </Box>
  );
};

/** today's login page's pitch, over its left panel */
const LoginPitch = (): ReactElement => (
  <Box position="relative" zIndex={1} maxWidth="500px" opacity={0.6}>
    <Heading size="xlarge" color="surface.text.gray.normal" marginBottom="spacing.4">
      Join 8 Million businesses that trust Razorpay to supercharge their business
    </Heading>
    <Box display="flex" gap="spacing.8" marginTop="spacing.6">
      <Box display="flex" alignItems="center" gap="spacing.2">
        <Text color="surface.text.gray.normal" size="small">
          ✦ 100+ Payment Methods
        </Text>
      </Box>
      <Box display="flex" alignItems="center" gap="spacing.2">
        <Text color="surface.text.gray.normal" size="small">
          ✦ Easy Integration
        </Text>
      </Box>
      <Box display="flex" alignItems="center" gap="spacing.2">
        <Text color="surface.text.gray.normal" size="small">
          ✦ Powerful Dashboard
        </Text>
      </Box>
    </Box>
  </Box>
);

/**
 * Today's login page as it uses `RazorSense`: `preset="default"` paused in its left panel. Paused from its mount, it shows its
 * still, with no GPU memory. `slitAngle`, `numSegments`, `startTime`, `zoom` and the other shader props apply only to
 * `rippleWave`.
 */
export const LoginPage: StoryFn<typeof RazorSenseComponent> = () => {
  const [assetsPreloaded, setAssetsPreloaded] = useState(false);

  useEffect(() => {
    preloadRazorSenseAssets('default')
      .then(() => setAssetsPreloaded(true))
      .catch(console.error);
  }, []);

  if (!assetsPreloaded) {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        height="100vh"
        backgroundColor="surface.background.gray.intense"
      >
        <Text>Loading...</Text>
      </Box>
    );
  }

  return (
    <Box
      display="flex"
      height="100vh"
      margin="-32px"
      backgroundColor="surface.background.gray.intense"
    >
      {/* Left Panel - RazorSense Gradient */}
      <Box
        flex="1"
        position="relative"
        overflow="hidden"
        display={{ base: 'none', m: 'flex' }}
        flexDirection="column"
        justifyContent="flex-end"
        padding="spacing.10"
      >
        {/* RazorSense Background */}
        <Box position="absolute" top="0px" left="0px" right="0px" bottom="0px" zIndex={0}>
          <RazorSenseComponent
            slitAngle={20 * (Math.PI / 180)}
            numSegments={20}
            startTime={8}
            animateLightIndependently={true}
            lightStartFrame={0}
            paused={true}
            width="100%"
            height="100%"
            preset="default"
            zoom={3}
            panX={0.0}
            panY={0.0}
          />
        </Box>

        {/* Content overlay */}
        <LoginPitch />
      </Box>

      {/* Right Panel - Login Form */}
      <LoginForm />
    </Box>
  );
};
LoginPage.storyName = 'Login Page';

/**
 * Today's login page with RazorSense's big piece behind it (`RazorSenseBackground`), as the login mirror has it: the piece laid
 * on the whole page (its box), placed and scaled as the login page places it for that size, and the form's panel over it. Light and dark are their own tunings: switch them in the bar.
 */
export const BackgroundLoginPage: StoryFn<typeof RazorSenseBackground> = () => {
  const ground = useDarkGround();
  const { colorScheme, setColorScheme } = useTheme();
  return (
    <Box
      margin="-32px"
      height="100vh"
      display="flex"
      flexDirection="column"
      backgroundColor={ground}
    >
      <Box display="flex" gap="spacing.3" alignItems="center" padding="spacing.4">
        <Button
          size="small"
          variant="secondary"
          onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
        >
          {colorScheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </Box>
      <Box flex="1" minHeight="0px" position="relative" display="flex" overflow="hidden">
        {/* the piece on the whole page, as the login mirror lays it: the form's panel goes over it */}
        <Box position="absolute" top="0px" left="0px" right="0px" bottom="0px">
          <RazorSenseBackground />
        </Box>
        <Box
          flex="1"
          position="relative"
          display={{ base: 'none', m: 'flex' }}
          flexDirection="column"
          justifyContent="flex-end"
          padding="spacing.10"
        >
          <LoginPitch />
        </Box>
        <Box position="relative" display="flex">
          <LoginForm />
        </Box>
      </Box>
    </Box>
  );
};
BackgroundLoginPage.storyName = 'Background Login Page';
BackgroundLoginPage.parameters = { controls: { disable: true } };
