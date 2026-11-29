import {
  DeleteWithUndoButton,
  Edit,
  ImageInput,
  SaveButton,
  SelectInput,
  SimpleForm,
  TextInput,
  Toolbar,
  required,
} from "@/admin";
import { statusChoices } from "./choices";
import { CoverPreview, imageAccept, toImageValue } from "./cover";

// 저장만 pessimistic이고 삭제는 실행 취소할 수 있게 둔다.
const toolbar = (
  <Toolbar>
    <SaveButton />
    <DeleteWithUndoButton />
  </Toolbar>
);

// gen:resource: 고칠 곳 — 입력을 선언의 writable·updateOnly 키로, 저장·삭제 방식을 계약에 맞춘다
export function PostEdit() {
  return (
    // 업로드 실패에도 폼 값과 고른 파일이 남도록 저장 응답을 기다린다(Review Focus 2).
    <Edit mutationMode="pessimistic">
      <SimpleForm toolbar={toolbar}>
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
