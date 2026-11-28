import { DateField, ReferenceField, SelectField, Show, SimpleShowLayout, TextField } from "@/admin";
import { statusChoices } from "./choices";

export function PostShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <SelectField source="status" choices={statusChoices} />
        <ReferenceField source="authorId" reference="users" />
        <TextField source="body" />
        <DateField source="createdAt" showTime />
        <DateField source="publishedAt" showTime />
      </SimpleShowLayout>
    </Show>
  );
}
