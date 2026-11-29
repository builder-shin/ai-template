import {
  DataTable,
  DateField,
  EmailField,
  List,
  ReferenceArrayField,
  ReferenceInput,
  SearchInput,
  SelectField,
  SelectInput,
} from "@/admin";
import { statusChoices } from "./choices";

const filters = [
  <SearchInput key="q" source="q" alwaysOn />,
  <SelectInput key="status" source="status" choices={statusChoices} />,
  <ReferenceInput key="role" source="role" reference="roles">
    <SelectInput optionText="name" />
  </ReferenceInput>,
];

export function UserList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }}>
      {/* 삭제는 서버가 거절할 수 있어 한 건씩 확인한다(D11). */}
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="name" />
        <DataTable.Col source="email" field={EmailField} />
        <DataTable.Col source="status" disableSort>
          <SelectField source="status" choices={statusChoices} />
        </DataTable.Col>
        <DataTable.Col source="roleIds" disableSort>
          <ReferenceArrayField source="roleIds" reference="roles" />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
      </DataTable>
    </List>
  );
}
