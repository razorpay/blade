import React from 'react';
import type { Meta, StoryFn } from '@storybook/react-vite';
import { Shimmer } from './';
import type { ShimmerProps } from './';
import { Box } from '~components/Box';
import { Button } from '~components/Button';
import { Link } from '~components/Link';
import { Heading, Text } from '~components/Typography';
import { TextInput } from '~components/Input/TextInput';
import { ArrowRightIcon } from '~components/Icons';
import { Badge } from '~components/Badge';
import { Amount } from '~components/Amount';
import { Card, CardBody } from '~components/Card';

export default {
  title: 'Motion/Shimmer',
  component: Shimmer,
  args: {
    isActive: true,
    repeat: 2,
    delay: 'gentle',
    duration: 'xgentle',
    motionTriggers: ['mount'],
  },
  argTypes: {
    children: { table: { disable: true } },
    repeat: { control: 'select', options: [1, 2, 3, 'infinite'] },
    duration: { control: 'inline-radio', options: ['gentle', 'xgentle', '2xgentle'] },
    motionTriggers: { control: 'check', options: ['mount', 'in-view'] },
  },
} as Meta<ShimmerProps>;

/**
 * Replays the shimmer by switching it off and on, so each story can be watched again without reloading.
 */
const useReplay = (): [boolean, () => void] => {
  const [isActive, setIsActive] = React.useState(true);
  const replay = (): void => {
    setIsActive(false);
    requestAnimationFrame(() => setIsActive(true));
  };
  return [isActive, replay];
};

const PlaygroundTemplate: StoryFn<typeof Shimmer> = (args) => {
  const [isActive, replay] = useReplay();
  return (
    <Box display="flex" flexDirection="column" gap="spacing.5" alignItems="flex-start">
      <Shimmer {...args} isActive={args.isActive && isActive}>
        <Link href="#" icon={ArrowRightIcon} iconPosition="right">
          Big amount? Collect in instalments
        </Link>
      </Shimmer>
      <Button size="small" variant="secondary" onClick={replay}>
        Replay
      </Button>
    </Box>
  );
};

export const Playground = PlaygroundTemplate.bind({});

const formatInr = (value: number): string => new Intl.NumberFormat('en-IN').format(value);

/**
 * Recreates the instalments nudge from the Payment Links motion video:
 * the link shows up once the amount is big enough and shimmers twice to catch the eye.
 */
export const InstalmentsNudge: StoryFn<typeof Shimmer> = () => {
  const [amount, setAmount] = React.useState('');
  const numericAmount = Number(amount.replace(/,/g, '')) || 0;
  const isBigAmount = numericAmount >= 10000;

  return (
    <Box display="flex" flexDirection="column" gap="spacing.2" maxWidth="320px">
      <TextInput
        label="Amount requested"
        prefix="INR"
        placeholder="Type 25000"
        value={amount}
        onChange={({ value }) => setAmount(value ?? '')}
      />
      {numericAmount > 0 ? (
        <Text size="small" color="surface.text.gray.muted">
          ₹{formatInr(numericAmount)}
        </Text>
      ) : null}
      {isBigAmount ? (
        <Shimmer>
          <Link href="#" size="small" icon={ArrowRightIcon} iconPosition="right">
            Big amount? Collect in instalments
          </Link>
        </Shimmer>
      ) : null}
    </Box>
  );
};

/**
 * Any Blade text inside <Shimmer> picks it up, in its own colour. No new colour tokens needed.
 */
export const OnAnyText: StoryFn<typeof Shimmer> = (args) => {
  const [isActive, replay] = useReplay();
  return (
    <Box display="flex" flexDirection="column" gap="spacing.5" alignItems="flex-start">
      <Shimmer {...args} isActive={isActive}>
        <Heading size="large">Heading shimmers too</Heading>
        <Text>Regular body text in the default gray</Text>
        <Text color="feedback.text.positive.intense" weight="semibold">
          Payment received
        </Text>
        <Text color="feedback.text.notice.intense" weight="semibold">
          Settlement on hold
        </Text>
        <Link href="#">Plain link without an icon</Link>
      </Shimmer>
      <Button size="small" variant="secondary" onClick={replay}>
        Replay
      </Button>
    </Box>
  );
};

/**
 * Anything whose text Blade draws through BaseText picks it up: only the letters, never the
 * background, border or icons. Text the component draws another way (like an input's value) stays plain.
 */
export const OnOtherComponents: StoryFn<typeof Shimmer> = (args) => {
  const [isActive, replay] = useReplay();
  return (
    <Box display="flex" flexDirection="column" gap="spacing.5" alignItems="flex-start">
      <Shimmer {...args} isActive={isActive}>
        <Badge color="positive" icon={ArrowRightIcon}>
          New badge
        </Badge>
        <Button variant="primary" icon={ArrowRightIcon} iconPosition="right">
          Primary button label
        </Button>
        <Amount value={250000} size="large" />
        <Box maxWidth="280px">
          <TextInput label="Input label" defaultValue="Input value stays plain" />
        </Box>
        <Card>
          <CardBody>
            <Text weight="semibold">Card title</Text>
            <Text size="small" color="surface.text.gray.muted">
              Everything inside the card shimmers together
            </Text>
          </CardBody>
        </Card>
      </Shimmer>
      <Button size="small" variant="secondary" onClick={replay}>
        Replay
      </Button>
    </Box>
  );
};

/**
 * Amount draws ₹, the number and the decimals as separate pieces of text.
 * They share one band, so it travels through the whole amount instead of flashing in each piece at once.
 */
export const SplitText: StoryFn<typeof Shimmer> = (args) => {
  const [isActive, replay] = useReplay();
  return (
    <Box display="flex" flexDirection="column" gap="spacing.5" alignItems="flex-start">
      <Shimmer {...args} isActive={isActive}>
        <Amount value={1250000.75} size="medium" type="display" />
      </Shimmer>
      <Button size="small" variant="secondary" onClick={replay}>
        Replay
      </Button>
    </Box>
  );
};

/**
 * The three speeds side by side. Each sweep is followed by a pause of the same length.
 */
export const Speeds: StoryFn<typeof Shimmer> = () => {
  const [isActive, replay] = useReplay();
  const speeds: { duration: ShimmerProps['duration']; label: string }[] = [
    { duration: 'gentle', label: 'gentle · 480ms · quick glint' },
    { duration: 'xgentle', label: 'xgentle · 640ms · default, matches the video' },
    { duration: '2xgentle', label: '2xgentle · 960ms · slow and calm' },
  ];
  return (
    <Box display="flex" flexDirection="column" gap="spacing.6" alignItems="flex-start">
      {speeds.map(({ duration, label }) => (
        <Box key={duration} display="flex" flexDirection="column" gap="spacing.2">
          <Text size="small" color="surface.text.gray.muted">
            {label}
          </Text>
          <Shimmer duration={duration} isActive={isActive}>
            <Link href="#" icon={ArrowRightIcon} iconPosition="right">
              Big amount? Collect in instalments
            </Link>
          </Shimmer>
        </Box>
      ))}
      <Button size="small" variant="secondary" onClick={replay}>
        Replay
      </Button>
    </Box>
  );
};

/**
 * For loading states the band can keep going until the work is done.
 */
export const LoadingState: StoryFn<typeof Shimmer> = () => (
  <Shimmer repeat="infinite" delay="2xquick">
    <Text color="surface.text.gray.muted">Thinking…</Text>
  </Shimmer>
);

/**
 * Starts only when the text scrolls into view. Scroll down to see it.
 */
export const InView: StoryFn<typeof Shimmer> = () => (
  <Box>
    <Text color="surface.text.gray.muted">Scroll down ↓</Text>
    <Box height="120vh" />
    <Shimmer motionTriggers={['in-view']}>
      <Link href="#" icon={ArrowRightIcon} iconPosition="right">
        Big amount? Collect in instalments
      </Link>
    </Shimmer>
    <Box height="40vh" />
  </Box>
);
