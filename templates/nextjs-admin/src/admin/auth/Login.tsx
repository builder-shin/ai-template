import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/Stack";
import { useCheckAuth, useDefaultTitle, useNavigate, useTranslate } from "ra-core";
import { useEffect, type ReactNode } from "react";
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
    <Center className={className} minHeight="100dvh" padding={4}>
      <Card width="100%" maxWidth={400}>
        <VStack gap={4}>
          <Heading level={1}>
            {typeof title === "string" ? translate(title, { _: title }) : title}
          </Heading>
          {children}
        </VStack>
      </Card>
    </Center>
  );
}
