import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { linkProps, scrollState } from "./Button";
import { useRecordButton, type EditButtonProps } from "./EditButton";

export type ShowButtonProps = EditButtonProps;

export function ShowButton({
  className,
  icon = <Icon icon="ra:show" />,
  scrollToTop = true,
  ...props
}: ShowButtonProps) {
  const button = useRecordButton("show", props);
  return (
    button && (
      <Button
        className={className}
        icon={icon}
        variant="ghost"
        {...button}
        {...linkProps({ pathname: button.href, state: scrollState(scrollToTop) })}
      />
    )
  );
}
