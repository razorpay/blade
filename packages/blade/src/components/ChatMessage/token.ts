import { border, size } from '~tokens/global';
import { makeSize } from '~utils/makeSize';

type CardStyle = {
  bottom: number;
  right: number;
  transform: string;
  nativeTransform: { rotate: string }[];
  zIndex: number;
};

const chatMessageToken = {
  default: {},
  self: {
    padding: 'spacing.4',
    backgroundColor: {
      default: 'surface.background.gray.intense',
      error: 'feedback.background.negative.subtle',
    },
    // Web self bubble. Native still uses the values above.
    web: {
      backgroundColor: 'feedback.background.neutral.subtle',
      textColor: 'surface.text.gray.subtle',
      // 10px and 14px have no spacing token. The nearest are spacing.3 (8px) and spacing.4 (12px).
      padding: [makeSize(size[10]), makeSize(size[14])],
      // 18px corners have no radius token. The 4px bottom-right corner is radius xsmall.
      borderRadius: {
        corner: size[18],
        tail: border.radius.xsmall,
      },
    },
  },
  imagePreview: {
    maxVisibleStackImages: 3,
    previewImageSize: '120px',
    previewImageSizePx: size[120],
    stackHeightOffset: size[12],
    singleCardStyle: {
      bottom: size[0],
      right: size[0],
      transform: 'rotate(0deg)',
      nativeTransform: [{ rotate: '0deg' }],
      zIndex: 3,
    } as CardStyle,
    stackCardStyles: [
      {
        bottom: size[0],
        right: size[32],
        transform: 'rotate(0deg)',
        nativeTransform: [{ rotate: '0deg' }],
        zIndex: 3,
      },
      {
        bottom: size[59],
        right: size[10],
        transform: 'rotate(15deg)',
        nativeTransform: [{ rotate: '15deg' }],
        zIndex: 2,
      },
      {
        bottom: size[42],
        right: size[62],
        transform: 'rotate(-15deg)',
        nativeTransform: [{ rotate: '-15deg' }],
        zIndex: 1,
      },
    ] as CardStyle[],
  },
  messageBubble: {
    // React Native only. This subtle shadow (offset y 0.5px, 4px blur) is used instead of the
    // `lowRaised` elevation token, which renders a heavier/darker shadow on native
    // (offset y 2, radius 2, Android elevation 8). The web self bubble has no shadow.
    nativeShadow: {
      light: {
        shadowColor: 'hsla(206, 10%, 29%, 1)',
        shadowOpacity: 0.06,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 0.5 },
        elevation: 1,
      },
      dark: {
        shadowColor: 'hsla(0, 0%, 0%, 1)',
        shadowOpacity: 0.18,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 0.5 },
        elevation: 1,
      },
    },
  },
} as const;

export { chatMessageToken };
