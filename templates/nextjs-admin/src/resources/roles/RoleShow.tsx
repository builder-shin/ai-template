import {
  BooleanField,
  DataTable,
  ReferenceArrayField,
  Show,
  SimpleShowLayout,
  TextField,
} from "@/admin";

export function RoleShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="name" />
        <TextField source="description" />
        <BooleanField source="isSystem" />
        <ReferenceArrayField source="permissions" reference="permissions">
          <DataTable bulkActionButtons={false}>
            <DataTable.Col source="id" />
            <DataTable.Col source="group" />
            <DataTable.Col source="description" />
          </DataTable>
        </ReferenceArrayField>
      </SimpleShowLayout>
    </Show>
  );
}
