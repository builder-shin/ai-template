import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useDefaultTitle, useTranslate } from "ra-core";
import { Title } from "./Title";

export interface AuthenticationErrorProps {
  className?: string;
  textPrimary?: string;
  textSecondary?: string;
}

export function AuthenticationError({
  className,
  textPrimary = "ra.page.authentication_error",
  textSecondary = "ra.message.authentication_error",
}: AuthenticationErrorProps) {
  const translate = useTranslate();
  const title = useDefaultTitle();
  return (
    <>
      <Title defaultTitle={title} />
      <EmptyState
        className={className}
        title={translate(textPrimary, { _: textPrimary })}
        description={translate(textSecondary, { _: textSecondary })}
      />
    </>
  );
}
