import { Icon } from "@astryxdesign/core/Icon";
import { usePreferencesEditor } from "ra-core";
import {
  IconButtonWithTooltip,
  type IconButtonWithTooltipProps,
} from "../button/IconButtonWithTooltip";

export interface InspectorButtonProps extends Omit<IconButtonWithTooltipProps, "label"> {
  label?: string;
}

/** 편집 모드를 켜고 끄는 아이콘 버튼. 앱 바에 둔다. */
export function InspectorButton({
  label = "ra.configurable.configureMode",
  children = <Icon icon="ra:configure" />,
  ...props
}: InspectorButtonProps) {
  const { enable, disable, setPreferenceKey, isEnabled } = usePreferencesEditor();
  const handleClick = () => {
    if (isEnabled) {
      disable();
      setPreferenceKey(null);
    } else {
      enable();
    }
  };
  return (
    <IconButtonWithTooltip label={label} onClick={handleClick} {...props}>
      {children}
    </IconButtonWithTooltip>
  );
}
