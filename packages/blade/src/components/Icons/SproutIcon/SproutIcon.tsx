import { Svg, Path } from '../_Svg';
import type { IconComponent } from '..';
import useIconProps from '../useIconProps';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';

const _SproutIcon: IconComponent = ({ size, color, ...styledProps }) => {
  const { height, width, iconColor } = useIconProps({ size, color });

  return (
    <Svg {...styledProps} width={width} height={height} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20 3C20.5523 3 21 3.44772 21 4C21 6.20967 20.3046 8.24586 18.752 9.72461C17.3843 11.027 15.4496 11.802 13 11.9658V20H17C17.5523 20 18 20.4477 18 21C18 21.5523 17.5523 22 17 22H7C6.44772 22 6 21.5523 6 21C6 20.4477 6.44772 20 7 20H11V14.9717C8.58974 14.8355 6.67624 14.1969 5.30859 13.0898C3.72829 11.8106 3 10.0062 3 8C3 7.44772 3.44772 7 4 7C6.88536 7 9.1397 7.65412 10.6914 8.91016C10.8518 9.03999 11.0016 9.17707 11.1445 9.31738C11.4203 7.76862 12.0993 6.36941 13.248 5.27539C14.7968 3.80056 17.0726 3 20 3ZM5.09277 9.03809C5.28518 10.0556 5.77638 10.8955 6.56641 11.5352C7.48243 12.2767 8.88855 12.8178 10.9062 12.9609C10.7137 11.9439 10.2233 11.1042 9.43359 10.4648C8.51741 9.72317 7.11103 9.18109 5.09277 9.03809ZM18.9297 5.04492C16.9393 5.21213 15.5464 5.84891 14.627 6.72461C13.7719 7.53911 13.2472 8.63543 13.0693 9.9541C15.0602 9.787 16.4534 9.15122 17.373 8.27539C18.2283 7.46072 18.7519 6.36397 18.9297 5.04492Z"
        fill={iconColor}
      />
    </Svg>
  );
};

const SproutIcon = assignWithoutSideEffects(_SproutIcon, {
  componentId: 'SproutIcon',
});

export default SproutIcon;
