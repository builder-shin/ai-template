import { FieldLabel } from "@astryxdesign/core/Field";
import { VStack } from "@astryxdesign/core/Stack";
import { useTranslateLabel } from "ra-core";
import { useId, type ReactElement, type ReactNode } from "react";

export interface LabeledProps {
  children: ReactElement;
  className?: string;
  isRequired?: boolean;
  label?: ReactNode;
  resource?: string;
  source?: string;
}

export function Labeled({
  children,
  className,
  isRequired,
  label,
  resource,
  source,
}: LabeledProps) {
  const translateLabel = useTranslateLabel();
  const id = useId();
  const childProps = children.props as { label?: ReactNode; source?: string };
  const childType = children.type as { displayName?: string } | string;
  const shown =
    label !== false &&
    childProps.label !== false &&
    typeof childType !== "string" &&
    childType?.displayName !== "Labeled";
  const text = shown
    ? translateLabel({
        label: label || childProps.label,
        ...(source || childProps.source ? { source: source || childProps.source } : {}),
        ...(resource ? { resource } : {}),
      })
    : null;
  return (
    <VStack gap={0.5} hAlign="start" className={className ?? ""}>
      {typeof text === "string" ? (
        <FieldLabel label={text} inputID={id} isGroupLabel isRequired={isRequired ?? false} />
      ) : (
        text
      )}
      {children}
    </VStack>
  );
}
Labeled.displayName = "Labeled";
