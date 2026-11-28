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

// gen:resource: 고칠 곳 — 보이는 필드를 계약 속성과 관계로 바꾼다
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
