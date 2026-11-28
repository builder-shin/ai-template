import {
  AutocompleteArrayInput,
  Create,
  PasswordInput,
  ReferenceArrayInput,
  SelectInput,
  SimpleForm,
  TextInput,
  type RaRecord,
  email,
  required,
} from "@/admin";
import { localeChoices } from "./choices";

// 역할 입력은 고르지 않아도 빈 배열을 준다. 빈 배열은 계약상 "역할 없음"이므로 빼서
// relationships를 보내지 않고 계약 기본값 member가 되게 한다.
const transform = ({ roleIds, ...data }: RaRecord) =>
  Array.isArray(roleIds) && roleIds.length > 0 ? { ...data, roleIds } : data;

export function UserCreate() {
  return (
    <Create transform={transform}>
      <SimpleForm>
        <TextInput source="email" type="email" validate={[required(), email()]} />
        <PasswordInput source="password" validate={required()} />
        <TextInput source="name" />
        <SelectInput source="locale" choices={localeChoices} />
        <ReferenceArrayInput source="roleIds" reference="roles">
          <AutocompleteArrayInput helperText="resources.users.helpers.roleIds" />
        </ReferenceArrayInput>
      </SimpleForm>
    </Create>
  );
}
