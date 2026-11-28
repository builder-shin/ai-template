import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  useResourceDefinition,
  useShowContext,
  type RaRecord,
  type ShowControllerResult,
} from "ra-core";
import type { ReactNode } from "react";
import { EditButton } from "../button/EditButton";
import { Title } from "../layout/Title";
import { TopToolbar } from "../layout/TopToolbar";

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

// react-admin ShowActions: 편집 화면이 있으면 EditButton(권한은 버튼이 본다).
const defaultActions = (
  <TopToolbar>
    <EditButton />
  </TopToolbar>
);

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
      {title !== false && <Title title={title} {...(defaultTitle ? { defaultTitle } : {})} />}
      {finalActions !== false && finalActions}
      <HStack gap={2} vAlign="start">
        <Card width="100%">{showError ? error : render ? render(showContext) : children}</Card>
        {aside}
      </HStack>
    </VStack>
  );
}
