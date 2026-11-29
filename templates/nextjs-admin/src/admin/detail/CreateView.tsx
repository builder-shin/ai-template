import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { useCreateContext, type CreateControllerResult } from "ra-core";
import type { ReactNode } from "react";
import { Title } from "../layout/Title";

export interface CreateViewProps {
  actions?: ReactNode | false;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  render?: (createContext: CreateControllerResult) => ReactNode;
  title?: ReactNode;
}

export function CreateView({
  actions,
  aside,
  children,
  className,
  render,
  title,
}: CreateViewProps) {
  const createContext = useCreateContext();
  const { defaultTitle } = createContext;
  return (
    <VStack className={["create-page", className].filter(Boolean).join(" ")} gap={2}>
      {title !== false && (
        <Title
          title={title}
          {...(defaultTitle ? { defaultTitle } : {})}
          preferenceKey={`${createContext.resource}.create.title`}
        />
      )}
      {actions}
      <HStack gap={2} vAlign="start">
        <Card width="100%">{render ? render(createContext) : children}</Card>
        {aside}
      </HStack>
    </VStack>
  );
}
