import {
  DateField,
  FileField,
  ImageField,
  NumberField,
  ReferenceField,
  SelectField,
  Show,
  SimpleShowLayout,
  TextField,
  WithRecord,
} from "@/admin";
import { sizeOptions } from "./FileList";
import { statusChoices } from "./resource";

// meta.downloadUrl은 ready 파일에만 있는 짧은 수명의 서명 URL이다. 화면에만 보이고 기록하지 않는다.
export function FileShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="filename" />
        <TextField source="contentType" />
        <NumberField source="size" options={sizeOptions} />
        <SelectField source="status" choices={statusChoices} />
        <ReferenceField source="ownerId" reference="users" />
        <DateField source="createdAt" showTime />
        <FileField source="meta.downloadUrl" title="filename" />
        <WithRecord
          label="resources.files.fields.preview"
          render={(record) =>
            String(record.contentType).startsWith("image/") ? (
              <ImageField source="meta.downloadUrl" title="filename" />
            ) : null
          }
        />
      </SimpleShowLayout>
    </Show>
  );
}
