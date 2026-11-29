import { Show, SimpleShowLayout, TextField } from "@/admin";

export function PermissionShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="id" />
        <TextField source="group" />
        <TextField source="description" />
      </SimpleShowLayout>
    </Show>
  );
}
