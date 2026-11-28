import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  useResourceDefinition,
  useShowContext,
  type RaRecord,
  type ShowControllerResult,
} from "ra-core";
import type { ReactNode } from "react";
import { Title } from "../layout/Title";
import { ShowActions } from "./ShowActions";

export interface ShowViewProps<RecordType extends RaRecord = RaRecord> {
  actions?: ReactNode | false;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  emptyWhileLoading?: boolean;
  error?: ReactNode;
  render?: (showContext: ShowControllerResult<RecordType>) => ReactNode;
  title?: ReactNode;
}

const defaultActions = <ShowActions />;

export function ShowView<RecordType extends RaRecord = RaRecord>({
  actions,
  aside,
  children,
  className,
  emptyWhileLoading = false,
  error,
  render,
  title,
}: ShowViewProps<RecordType>) {
  const showContext = useShowContext<RecordType>();
  const { defaultTitle, isPending, record, error: errorState } = showContext;
  const { hasEdit } = useResourceDefinition();
  const finalActions = actions === undefined && hasEdit ? defaultActions : actions;
  const showError = errorState && error !== false && error !== undefined;
  if (!record && isPending && emptyWhileLoading && !showError) return null;
  return (
    <VStack className={["show-page", className].filter(Boolean).join(" ")} gap={2}>
      {title !== false && (
        <Title
          title={title}
          {...(defaultTitle ? { defaultTitle } : {})}
          preferenceKey={`${showContext.resource}.show.title`}
        />
      )}
      {finalActions !== false && finalActions}
      <HStack gap={2} vAlign="start">
        <Card width="100%">{showError ? error : render ? render(showContext) : children}</Card>
        {aside}
      </HStack>
    </VStack>
  );
}
