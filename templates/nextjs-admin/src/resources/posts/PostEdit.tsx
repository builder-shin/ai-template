import { Edit, ImageInput, SelectInput, SimpleForm, TextInput, required } from "@/admin";
import { statusChoices } from "./choices";
import { CoverPreview, imageAccept, toImageValue } from "./cover";

export function PostEdit() {
  return (
    <Edit>
      <SimpleForm>
        <TextInput source="title" validate={required()} />
        <TextInput source="body" multiline rows={12} />
        <SelectInput source="status" choices={statusChoices} validate={required()} />
        <ImageInput source="coverImageId" accept={imageAccept} format={toImageValue}>
          <CoverPreview />
        </ImageInput>
      </SimpleForm>
    </Edit>
  );
}
