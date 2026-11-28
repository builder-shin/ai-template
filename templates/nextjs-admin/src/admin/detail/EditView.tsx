import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  useEditContext,
  useResourceDefinition,
  type EditControllerResult,
  type RaRecord,
} from "ra-core";
import type { ReactNode } from "react";
import { Title } from "../layout/Title";
import { EditActions } from "./EditActions";

export interface EditViewProps<RecordType extends RaRecord = RaRecord> {
  actions?: ReactNode | false;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  emptyWhileLoading?: boolean;
  error?: ReactNode;
  render?: (editContext: EditControllerResult<RecordType>) => ReactNode;
  title?: ReactNode;
}

const defaultActions = <EditActions />;

export function EditView<RecordType extends RaRecord = RaRecord>({
  actions,
  aside,
  children,
  className,
  emptyWhileLoading = false,
  error,
  render,
  title,
}: EditViewProps<RecordType>) {
  const editContext = useEditContext<RecordType>();
  const { defaultTitle, isPending, record, error: errorState } = editContext;
  const { hasShow } = useResourceDefinition();
  const finalActions = actions === undefined && hasShow ? defaultActions : actions;
  const showError = errorState && error !== false && error !== undefined;
  if (!record && isPending && emptyWhileLoading && !showError) return null;
  return (
    <VStack className={["edit-page", className].filter(Boolean).join(" ")} gap={2}>
      {title !== false && (
        <Title
          title={title}
          {...(defaultTitle ? { defaultTitle } : {})}
          preferenceKey={`${editContext.resource}.edit.title`}
        />
      )}
      {finalActions}
      <HStack gap={2} vAlign="start">
        <Card width="100%">
          {showError ? error : render ? render(editContext) : record ? children : null}
        </Card>
        {aside}
      </HStack>
    </VStack>
  );
}
