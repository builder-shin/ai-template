import { Edit, SelectInput, SimpleForm, TextInput, required } from "@/admin";
import { statusChoices } from "./choices";

export function PostEdit() {
  return (
    <Edit>
      <SimpleForm>
        <TextInput source="title" validate={required()} />
        <TextInput source="body" multiline rows={12} />
        <SelectInput source="status" choices={statusChoices} validate={required()} />
      </SimpleForm>
    </Edit>
  );
}
