import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { useSimpleFormIterator, useSimpleFormIteratorItem } from "ra-core";
import { IconButtonWithTooltip } from "../../button/IconButtonWithTooltip";

export interface ReOrderButtonsProps {
  className?: string;
}

/** 이 항목을 한 칸 위나 아래로 옮긴다. 끝에서는 그 방향 버튼을 끈다. */
export function ReOrderButtons({ className }: ReOrderButtonsProps) {
  const { index, total, reOrder } = useSimpleFormIteratorItem();
  const { source } = useSimpleFormIterator();
  return (
    <HStack
      gap={0}
      className={[`button-reorder button-reorder-${source}-${index}`, className]
        .filter(Boolean)
        .join(" ")}
    >
      <IconButtonWithTooltip
        label="ra.action.move_up"
        size="small"
        onClick={() => reOrder(index - 1)}
        disabled={index <= 0}
      >
        <Icon icon="ra:up" />
      </IconButtonWithTooltip>
      <IconButtonWithTooltip
        label="ra.action.move_down"
        size="small"
        onClick={() => reOrder(index + 1)}
        disabled={total == null || index >= total - 1}
      >
        <Icon icon="ra:down" />
      </IconButtonWithTooltip>
    </HStack>
  );
}
