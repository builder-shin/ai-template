import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { VStack } from "@astryxdesign/core/Stack";
import type { ReactNode } from "react";

export interface AuthLayoutProps {
  children?: ReactNode;
  className?: string;
}

/** 로그인·인증 화면의 가운데 카드. */
export function AuthLayout({ children, className }: AuthLayoutProps) {
  return (
    <Center className={className} minHeight="100dvh" padding={4}>
      <Card width="100%" maxWidth={400}>
        <VStack gap={4}>{children}</VStack>
      </Card>
    </Center>
  );
}
