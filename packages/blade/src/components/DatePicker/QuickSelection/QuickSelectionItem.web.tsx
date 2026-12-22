import { isReactNative } from '~utils';
import { BaseMenuItem } from '~components/BaseMenu';

type QuickSelectionItemProps = {
  children: string;
  isSelected: boolean;
  isDisabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
};
const QuickSelectionItem = ({
  children,
  onClick,
  isSelected,
  isDisabled,
}: QuickSelectionItemProps): React.ReactElement => {
  return (
    <BaseMenuItem
      as={!isReactNative() ? 'button' : undefined}
      selectionType="single"
      isSelected={isSelected}
      isDisabled={isDisabled}
      onClick={onClick}
      title={children}
      role="option"
      data-analytics-name={children}
    />
  );
};

export { QuickSelectionItem };
