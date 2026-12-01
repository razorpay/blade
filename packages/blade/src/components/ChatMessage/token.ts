import { size } from '~tokens/global';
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
    // 10px and 14px have no spacing token. The nearest are spacing.3 (8px) and spacing.4 (12px).
    padding: [makeSize(size[10]), makeSize(size[14])],
    backgroundColor: {
      default: 'feedback.background.neutral.subtle',
      error: 'feedback.background.negative.subtle',
    },
    textColor: 'surface.text.gray.subtle',
    borderRadius: 'large',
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
} as const;

export { chatMessageToken };
