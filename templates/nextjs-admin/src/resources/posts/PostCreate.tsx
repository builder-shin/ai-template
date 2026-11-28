import { Create, ImageInput, SelectInput, SimpleForm, TextInput, required } from "@/admin";
import { statusChoices } from "./choices";
import { CoverPreview, imageAccept, toImageValue } from "./cover";

// gen:resource: 고칠 곳 — 기본값과 입력을 선언의 writable·createOnly 키로 바꾼다
const defaultValues = { status: "draft", body: "" };

export function PostCreate() {
  return (
    <Create>
      <SimpleForm defaultValues={defaultValues}>
        <TextInput source="title" validate={required()} />
        <TextInput source="body" multiline rows={12} />
        <SelectInput source="status" choices={statusChoices} validate={required()} />
        <ImageInput source="coverImageId" accept={imageAccept} format={toImageValue}>
          <CoverPreview />
        </ImageInput>
      </SimpleForm>
    </Create>
  );
}
