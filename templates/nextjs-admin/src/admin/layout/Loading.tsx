import { Center } from "@astryxdesign/core/Center";
import { Spinner } from "@astryxdesign/core/Spinner";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useTimeout, useTranslate } from "ra-core";
import { loadingPrimaryKey, loadingSecondaryKey } from "./keys";

export interface LoadingProps {
  className?: string;
  loadingPrimary?: string;
  loadingSecondary?: string;
  timeout?: number;
}

export function Loading({
  className,
  loadingPrimary = loadingPrimaryKey,
  loadingSecondary = loadingSecondaryKey,
  timeout = 1000,
}: LoadingProps) {
  const oneSecondHasPassed = useTimeout(timeout);
  const translate = useTranslate();
  if (!oneSecondHasPassed) return null;
  const primary = translate(loadingPrimary, { _: loadingPrimary });
  return (
    <Center className={className} height="100%" padding={6}>
      <VStack gap={3} hAlign="center">
        <Spinner size="xl" aria-label={primary} label={primary} />
        <Text color="secondary">{translate(loadingSecondary, { _: loadingSecondary })}</Text>
      </VStack>
    </Center>
  );
}
