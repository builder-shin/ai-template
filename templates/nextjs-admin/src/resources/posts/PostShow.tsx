import {
  DateField,
  ImageField,
  ReferenceField,
  SelectField,
  Show,
  SimpleShowLayout,
  TextField,
} from "@/admin";
import { statusChoices } from "./choices";

export function PostShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <SelectField source="status" choices={statusChoices} />
        <ReferenceField source="authorId" reference="users" />
        <TextField source="body" />
        <ReferenceField source="coverImageId" reference="files" link={false}>
          <ImageField source="meta.downloadUrl" title="filename" />
        </ReferenceField>
        <DateField source="createdAt" showTime />
        <DateField source="publishedAt" showTime />
      </SimpleShowLayout>
    </Show>
  );
}
