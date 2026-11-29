import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useTranslate } from "ra-core";
import type { ReactNode } from "react";

export interface FilterListSectionProps {
  children?: ReactNode;
  className?: string;
  icon: ReactNode;
  label: string;
}

/** 필터 사이드바의 머리(아이콘·번역한 이름)와 내용 */
export function FilterListSection({ children, className, icon, label }: FilterListSectionProps) {
  const translate = useTranslate();
  return (
    <VStack {...(className ? { className } : {})} gap={1}>
      <HStack gap={1} vAlign="center">
        {icon}
        <Text type="label">{translate(label, { _: label })}</Text>
      </HStack>
      {children}
    </VStack>
  );
}
