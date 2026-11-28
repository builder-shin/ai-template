import {
  DeleteButton,
  Edit,
  ReferenceArrayInput,
  SaveButton,
  SelectInput,
  SimpleForm,
  Toolbar,
} from "@/admin";
import { editableStatusChoices } from "./choices";

// 서버가 자기 자신(403)·마지막 관리자(422) 삭제를 거절한다. undoable이면 행이 사라졌다 되살아나므로
// 확인 대화상자를 거쳐 응답을 기다린다(D11).
const toolbar = (
  <Toolbar>
    <SaveButton />
    <DeleteButton mutationMode="pessimistic" />
  </Toolbar>
);

export function UserEdit() {
  return (
    // 마지막 관리자 비활성화 등 서버가 거절하는 저장도 응답을 기다려 화면이 먼저 바뀌지 않게 한다.
    <Edit mutationMode="pessimistic">
      <SimpleForm toolbar={toolbar}>
        <SelectInput source="status" choices={editableStatusChoices} />
        <ReferenceArrayInput source="roleIds" reference="roles" />
      </SimpleForm>
    </Edit>
  );
}
