import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useCheckAuth, useDefaultTitle, useNavigate, useTranslate } from "ra-core";
import { useEffect, type ReactNode } from "react";
import { AuthLayout } from "./AuthLayout";
import { LoginForm } from "./LoginForm";

export interface LoginProps {
  children?: ReactNode;
  /** 받지만 쓰지 않는다(MUI와 다른 점). */
  backgroundImage?: string;
  className?: string;
}

export function Login({ children = <LoginForm />, className }: LoginProps) {
  const checkAuth = useCheckAuth();
  const navigate = useNavigate();
  const translate = useTranslate();
  const title = useDefaultTitle();
  useEffect(() => {
    checkAuth({}, false)
      // 이미 로그인했으면 첫 화면으로 보낸다.
      .then(() => navigate("/"))
      .catch(() => undefined);
  }, [checkAuth, navigate]);
  return (
    <AuthLayout {...(className ? { className } : {})}>
      <VStack gap={2} hAlign="center">
        <Icon icon="ra:dashboard" size="lg" />
        <Heading level={1}>
          {typeof title === "string" ? translate(title, { _: title }) : title}
        </Heading>
        <Text color="secondary">{translate("app.login.description", { _: "" })}</Text>
      </VStack>
      {children}
    </AuthLayout>
  );
}
