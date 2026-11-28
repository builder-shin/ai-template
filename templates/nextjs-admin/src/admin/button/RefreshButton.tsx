import { Icon } from "@astryxdesign/core/Icon";
import { useRefresh } from "ra-core";
import type { MouseEvent, ReactNode } from "react";
import { Button, type ButtonProps } from "./Button";

export interface RefreshButtonProps extends Omit<ButtonProps, "children"> {
  icon?: ReactNode;
}

/** ra-core useRefresh로 화면의 쿼리를 다시 읽는다. */
export function RefreshButton({
  label = "ra.action.refresh",
  icon = <Icon icon="ra:refresh" />,
  onClick,
  ...rest
}: RefreshButtonProps) {
  const refresh = useRefresh();
  const handleClick = (event: MouseEvent) => {
    event.preventDefault();
    refresh();
    onClick?.(event);
  };
  return (
    <Button label={label} onClick={handleClick} {...rest}>
      {icon}
    </Button>
  );
}
