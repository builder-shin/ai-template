import { Icon } from "@astryxdesign/core/Icon";
import { useSimpleFormIterator, useSimpleFormIteratorItem } from "ra-core";
import {
  IconButtonWithTooltip,
  type IconButtonWithTooltipProps,
} from "../../button/IconButtonWithTooltip";

export type RemoveItemButtonProps = Omit<Partial<IconButtonWithTooltipProps>, "onClick">;

/** 이 항목을 지운다. */
export function RemoveItemButton(props: RemoveItemButtonProps) {
  const { remove, index } = useSimpleFormIteratorItem();
  const { source } = useSimpleFormIterator();
  const { className, ...rest } = props;
  return (
    <IconButtonWithTooltip
      label="ra.action.remove"
      size="small"
      onClick={() => remove()}
      className={[`button-remove button-remove-${source}-${index}`, className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      <Icon icon="ra:remove" />
    </IconButtonWithTooltip>
  );
}
