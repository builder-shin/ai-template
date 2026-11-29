import {
  CheckboxGroupInput,
  Create,
  ReferenceArrayInput,
  SimpleForm,
  TextInput,
  required,
} from "@/admin";

export function RoleCreate() {
  return (
    <Create>
      <SimpleForm>
        <TextInput source="name" validate={required()} />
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
    </Create>
  );
}
