import React, { useEffect, useRef } from 'react';
import type { ChatAnchors } from './chatDriver';
import type { Rect } from './placement';
import { BOTTOM_WAVE_REACH, WAVE_PIXELS, bottomWaveFrame, inputAnchor, rectIn } from './placement';
import { loadBottomWaveStill } from './stillLoaders';
import { findInputOver, watchTypingOver } from './typingOver';
import { useChatStage } from './useChatStage';
import { useStill, useStillFail, useStillOnlyLoad } from '../RazorSenseEngine/useStill';
import { useTheme } from '~components/BladeProvider';

/**
 * Where the wave settles in a box with no input over it (CSS px): under a chat input as wide as flow 9's (840, held to the box) and
 * as tall (97), whose bottom is the box's middle.
 */
const PLAIN_INPUT = { w: 840, h: 97 };
const plainInput = (w: number, h: number): Rect => {
  const width = Math.min(w, PLAIN_INPUT.w);
  return { left: (w - width) / 2, top: h / 2 - PLAIN_INPUT.h, width, height: PLAIN_INPUT.h };
};

type WaveInBoxProps = {
  /** its box's size (CSS px): it fills the box */
  w: number;
  h: number;
  isPaused: boolean;
  onLoad?: () => void;
  onError?: (error: Error) => void;
};

/**
 * RazorSense 2.0's bottom wave in a box it doesn't wrap (Inside Blade only: `RazorSense`'s `bottomWave`). The screen lays its chat
 * input over the box, so the wave settles under the input that sits over it the most (found as it mounts, and again as someone
 * types into one), and pulses with typing in any input over it: one listener on the document for every such wave, measuring only
 * as someone types. With no input over it, it settles in the box's middle and drifts.
 */
const WaveInBox = ({ w, h, isPaused, onLoad, onError }: WaveInBoxProps): React.ReactElement => {
  const mode = useTheme().colorScheme === 'dark' ? 'dark' : 'light';
  const stageRef = useRef<HTMLDivElement>(null);
  // (the input over it: the one typed into last, or found as it mounts)
  const inputRef = useRef<HTMLElement | null>(null);
  const sizeRef = useRef({ w, h });
  sizeRef.current = { w, h };
  const inputRect = (): Rect => {
    const stage = stageRef.current;
    return (
      (stage && rectIn(inputRef.current, stage)) ?? plainInput(sizeRef.current.w, sizeRef.current.h)
    );
  };
  const getAnchors = (): ChatAnchors => {
    const r = inputRect();
    const at = inputAnchor(r, 1);
    return {
      thinking: at,
      input: at,
      bar: { top: r.top, width: r.width, height: r.height },
      leaveAt: sizeRef.current.h,
    };
  };
  const { keystroke, isStill, isStillOnly } = useChatStage({
    moduleName: 'RazorSense',
    isEnabled: true,
    stageRef,
    isThinking: false,
    getAnchors,
    scale: 1,
    isPaused,
    onLoad,
    onError,
    layoutKey: `${w} ${h}`,
    maxPixels: WAVE_PIXELS,
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (stage) inputRef.current = findInputOver(stage);
    return watchTypingOver({
      getBox: () => stageRef.current,
      onType: (input) => {
        inputRef.current = input;
        keystroke();
      },
    });
  }, [keystroke]);

  // (a still that's all it can show and can't load: its onError, once)
  const onStillFail = useStillFail(isStillOnly, onError);
  const still = useStill(isStill, mode, loadBottomWaveStill, onStillFail);
  useStillOnlyLoad(isStillOnly && Boolean(still), onLoad);
  const [left, top] = still ? bottomWaveFrame(inputAnchor(inputRect(), 1), 1) : [0, 0];

  return (
    <div
      ref={stageRef}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}
    >
      {still ? (
        <img
          src={still}
          alt=""
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: `${BOTTOM_WAVE_REACH.side * 2}px`,
            height: `${BOTTOM_WAVE_REACH.up + BOTTOM_WAVE_REACH.down}px`,
            transform: `translate(${left}px, ${top}px)`,
          }}
        />
      ) : null}
    </div>
  );
};

export { WaveInBox };
