import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useTranslate } from "ra-core";

export interface AccessDeniedProps {
  className?: string;
  textPrimary?: string;
  textSecondary?: string;
}

export function AccessDenied({
  className,
  textPrimary = "ra.page.access_denied",
  textSecondary = "ra.message.access_denied",
}: AccessDeniedProps) {
  const translate = useTranslate();
  return (
    <EmptyState
      className={className}
      title={translate(textPrimary, { _: textPrimary })}
      description={translate(textSecondary, { _: textSecondary })}
    />
  );
}
