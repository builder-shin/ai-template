import { Icon } from "@astryxdesign/core/Icon";
import { useSimpleFormIterator } from "ra-core";
import {
  IconButtonWithTooltip,
  type IconButtonWithTooltipProps,
} from "../../button/IconButtonWithTooltip";

export type AddItemButtonProps = Partial<IconButtonWithTooltipProps>;

/** 배열 끝에 항목을 더한다. */
export function AddItemButton(props: AddItemButtonProps) {
  const { add, source } = useSimpleFormIterator();
  const { className, ...rest } = props;
  return (
    <IconButtonWithTooltip
      label="ra.action.add"
      size="small"
      onClick={() => add()}
      className={[`button-add button-add-${source}`, className].filter(Boolean).join(" ")}
      {...rest}
    >
      <Icon icon="ra:add" />
    </IconButtonWithTooltip>
  );
}
