import {
  DateField,
  EmailField,
  ReferenceArrayField,
  SelectField,
  Show,
  SimpleShowLayout,
  TextField,
} from "@/admin";
import { localeChoices, statusChoices } from "./choices";

export function UserShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="name" />
        <EmailField source="email" />
        <SelectField source="locale" choices={localeChoices} />
        <SelectField source="status" choices={statusChoices} />
        <DateField source="emailVerifiedAt" showTime />
        <ReferenceArrayField source="roleIds" reference="roles" />
        <DateField source="createdAt" showTime />
        <DateField source="updatedAt" showTime />
      </SimpleShowLayout>
    </Show>
  );
}
