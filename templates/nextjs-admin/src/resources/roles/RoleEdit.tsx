import {
  CheckboxGroupInput,
  DeleteButton,
  Edit,
  ReferenceArrayInput,
  SaveButton,
  SimpleForm,
  TextInput,
  Toolbar,
  WithRecord,
  required,
} from "@/admin";

// 시스템 역할은 서버가 삭제를 거절한다(422 role.system_role_protected). 버튼을 그리지 않고,
// 일반 역할도 확인 대화상자를 거쳐 응답을 기다린다(D11).
const toolbar = (
  <Toolbar>
    <SaveButton />
    <WithRecord
      render={(record) => (record.isSystem ? null : <DeleteButton mutationMode="pessimistic" />)}
    />
  </Toolbar>
);

export function RoleEdit() {
  return (
    // 권한 상승 403·시스템 역할 이름 422·이름 중복 422처럼 서버가 거절하는 저장도 응답을 기다린다.
    <Edit mutationMode="pessimistic">
      <SimpleForm toolbar={toolbar}>
        {/* 시스템 역할의 이름 변경은 서버가 422로 거절하므로 읽기 전용으로 둔다. */}
        <WithRecord
          render={(record) => (
            <TextInput source="name" validate={required()} readOnly={record.isSystem === true} />
          )}
        />
        <TextInput source="description" multiline />
        {/* 권한은 관계가 아니라 코드 배열 속성이다(D18). */}
        <ReferenceArrayInput
          source="permissions"
          reference="permissions"
          perPage={100}
          sort={{ field: "id", order: "ASC" }}
        >
          <CheckboxGroupInput optionText="description" validate={required()} />
        </ReferenceArrayInput>
      </SimpleForm>
    </Edit>
  );
}
