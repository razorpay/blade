import React, { useRef, useState } from 'react';
import type { ChatAnchors } from './chatDriver';
import { THINKING_REACH, thinkingFrame } from './placement';
import { loadThinkingStill } from './stillLoaders';
import { useChatStage } from './useChatStage';
import { FRESH_RANGES } from '../RazorSenseEngine/freshRanges';
import { useStill, useStillFail, useStillOnlyLoad } from '../RazorSenseEngine/useStill';
import { useTheme } from '~components/BladeProvider';
import clamp from '~utils/lodashButBetter/clamp';

/**
 * The thinking glow's middle from its slot (CSS px at scale 1): where most of it is, measured off its still (light 290 x 96, dark
 * 300 x 86). It's laid there in the box.
 */
const GLOW_MIDDLE = { x: 295, y: 91 };
/** the box the glow fills at scale 1 (most of it, 630 x 230 in light, and room round it to fade): a box this size draws it at scale 1 */
const GLOW_BOX = { w: 700, h: 300 };
/**
 * its box's edges, faded (as today's `zoomed` feathers its own): the glow reaches past a band's top and bottom, and a box cuts it
 * in a line
 */
const FEATHER =
  'linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent), linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)';

type ThinkingGlowProps = {
  /** its box's size (CSS px): it fills the box */
  w: number;
  h: number;
  isPaused: boolean;
  onLoad?: () => void;
  onError?: (error: Error) => void;
};

/**
 * RazorSense 2.0's thinking glow on its own, filling the box it's in (no label: it's laid in the box's middle). Inside Blade only:
 * `RazorSense`'s `zoomed`, behind a thinking message, draws with it. Its scale is set by its box as it mounts (as big as fits, held
 * in RazorSense 2.0's range); it follows the box after.
 */
const ThinkingGlow = ({
  w,
  h,
  isPaused,
  onLoad,
  onError,
}: ThinkingGlowProps): React.ReactElement => {
  const mode = useTheme().colorScheme === 'dark' ? 'dark' : 'light';
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale] = useState(() =>
    clamp(Math.min(w / GLOW_BOX.w, h / GLOW_BOX.h), FRESH_RANGES.scale.min, FRESH_RANGES.scale.max),
  );
  const slot: [number, number] = [w / 2 - GLOW_MIDDLE.x * scale, h / 2 - GLOW_MIDDLE.y * scale];
  const slotRef = useRef(slot);
  slotRef.current = slot;
  const getAnchors = (): ChatAnchors => ({ thinking: slotRef.current, input: slotRef.current });
  const { isStill, isStillOnly } = useChatStage({
    moduleName: 'RazorSense',
    isEnabled: true,
    stageRef,
    isThinking: true,
    getAnchors,
    scale,
    isPaused,
    onLoad,
    onError,
    layoutKey: `${w} ${h}`,
  });
  // (a still that's all it can show and can't load: its onError, once)
  const onStillFail = useStillFail(isStillOnly, onError);
  const still = useStill(isStill, mode, loadThinkingStill, onStillFail);
  useStillOnlyLoad(isStillOnly && Boolean(still), onLoad);
  const [left, top] = thinkingFrame(slot, scale);

  return (
    <div
      ref={stageRef}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        maskImage: FEATHER,
        maskComposite: 'intersect',
        WebkitMaskImage: FEATHER,
        WebkitMaskComposite: 'source-in',
      }}
    >
      {still ? (
        <img
          src={still}
          alt=""
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: `${(THINKING_REACH.left + THINKING_REACH.right) * scale}px`,
            height: `${(THINKING_REACH.up + THINKING_REACH.down) * scale}px`,
            transform: `translate(${left}px, ${top}px)`,
          }}
        />
      ) : null}
    </div>
  );
};

export { ThinkingGlow };
