import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { useTranslate } from "ra-core";

export interface AuthErrorProps {
  className?: string;
  title?: string;
  message?: string;
}

/** 인증 콜백 같은 인증 오류 화면. 로그인으로 돌아가는 링크가 있다. */
export function AuthError({
  className,
  title = "ra.page.error",
  message = "ra.message.auth_error",
}: AuthErrorProps) {
  const translate = useTranslate();
  return (
    <Center className={className} minHeight="100dvh" padding={4}>
      <EmptyState
        headingLevel={1}
        title={translate(title, { _: title })}
        description={translate(message, { _: message })}
        actions={
          <Button
            href="/login"
            label={translate("ra.auth.sign_in")}
            icon={<Icon icon="ra:lock" />}
          />
        }
      />
    </Center>
  );
}
