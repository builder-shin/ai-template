import {
  CodeBlock,
  DateField,
  FunctionField,
  ReferenceField,
  SelectField,
  Show,
  SimpleShowLayout,
  TextField,
  type RaRecord,
} from "@/admin";
import { TargetField } from "./AuditLogList";
import { actionChoices } from "./choices";

const metadata = (record: RaRecord) => (
  <CodeBlock code={JSON.stringify(record.metadata, null, 2)} language="json" />
);

export function AuditLogShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <DateField source="createdAt" showTime />
        <SelectField source="action" choices={actionChoices} />
        <ReferenceField source="actorId" reference="users" />
        <TargetField source="targetId" />
        <TextField source="ipAddress" />
        <FunctionField source="metadata" render={metadata} />
      </SimpleShowLayout>
    </Show>
  );
}
