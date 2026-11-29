import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useDefaultTitle, useResetErrorBoundaryOnLocationChange, useTranslate } from "ra-core";
import type { ErrorInfo } from "react";
import { Title } from "./Title";

export interface ErrorProps {
  error: globalThis.Error;
  errorInfo?: ErrorInfo;
  resetErrorBoundary: (...args: unknown[]) => void;
  className?: string;
}

/** 화면 오류. 오류 내용과 컴포넌트 스택은 개발 모드에서만 보인다(운영에 내부 정보를 내지 않는다). */
export function Error({ error, errorInfo, resetErrorBoundary, className }: ErrorProps) {
  const translate = useTranslate();
  const title = useDefaultTitle();
  useResetErrorBoundaryOnLocationChange(resetErrorBoundary);
  return (
    <>
      {title && <Title title={title} />}
      <Center className={className} padding={6}>
        <VStack gap={4} hAlign="center" role="alert">
          <Heading level={1}>{translate("ra.page.error")}</Heading>
          <Text>{translate("ra.message.error")}</Text>
          {process.env.NODE_ENV === "development" && (
            <VStack gap={2}>
              <Text weight="semibold">{translate(error.message, { _: error.message })}</Text>
              {errorInfo?.componentStack ? (
                <Text type="code" as="p">
                  {errorInfo.componentStack}
                </Text>
              ) : null}
            </VStack>
          )}
          <Button label={translate("ra.action.back")} onClick={() => window.history.go(-1)} />
        </VStack>
      </Center>
    </>
  );
}
