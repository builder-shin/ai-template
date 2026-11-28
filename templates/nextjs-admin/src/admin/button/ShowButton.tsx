import { Button } from "@astryxdesign/core/Button";
import { useRecordButton, type EditButtonProps } from "./EditButton";

export type ShowButtonProps = EditButtonProps;

export function ShowButton({ className, icon, scrollToTop: _, ...props }: ShowButtonProps) {
  const button = useRecordButton("show", props);
  return button && <Button className={className} icon={icon} variant="ghost" {...button} />;
}
