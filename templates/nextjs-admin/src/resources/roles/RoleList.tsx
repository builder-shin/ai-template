import {
  BooleanField,
  DataTable,
  DateField,
  List,
  ReferenceArrayField,
  SearchInput,
} from "@/admin";

const filters = [<SearchInput key="q" source="q" alwaysOn />];

export function RoleList() {
  return (
    <List filters={filters}>
      {/* 시스템 역할 삭제는 서버가 거절하므로 한 건씩 확인한다(D11). */}
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="name" />
        <DataTable.Col source="description" />
        <DataTable.Col source="isSystem" disableSort field={BooleanField} />
        <DataTable.Col source="permissions" disableSort>
          <ReferenceArrayField source="permissions" reference="permissions" />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
      </DataTable>
    </List>
  );
}
