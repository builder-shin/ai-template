import { Create, SelectInput, SimpleForm, TextInput, required } from "@/admin";
import { statusChoices } from "./choices";

const defaultValues = { status: "draft", body: "" };

export function PostCreate() {
  return (
    <Create>
      <SimpleForm defaultValues={defaultValues}>
        <TextInput source="title" validate={required()} />
        <TextInput source="body" multiline rows={12} />
        <SelectInput source="status" choices={statusChoices} validate={required()} />
      </SimpleForm>
    </Create>
  );
}
