import { BaseMenuItem } from '~components/BaseMenu';

type QuickSelectionItemProps = {
  children: string;
  isSelected: boolean;
  isDisabled?: boolean;
  onClick?: () => void;
};
const QuickSelectionItem = ({
  children,
  onClick,
  isSelected,
  isDisabled,
}: QuickSelectionItemProps): React.ReactElement => {
  return (
    <BaseMenuItem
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
