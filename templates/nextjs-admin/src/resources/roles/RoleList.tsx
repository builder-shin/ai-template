import {
  BooleanField,
  DataTable,
  DateField,
  List,
  ReferenceArrayField,
  RowActions,
  SearchInput,
} from "@/admin";

const filters = [<SearchInput key="q" source="q" alwaysOn />];

export function RoleList() {
  return (
    <List filters={filters}>
      {/* 시스템 역할 삭제는 서버가 거절하므로 한 건씩 확인한다(D11). */}
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="name" />
        {/* 선언 sort는 name·createdAt뿐이라 정렬되는 것처럼 보이지 않게 한다. */}
        <DataTable.Col source="description" disableSort />
        <DataTable.Col source="isSystem" disableSort field={BooleanField} />
        <DataTable.Col source="permissions" disableSort>
          <ReferenceArrayField source="permissions" reference="permissions" />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
        <DataTable.Col>
          <RowActions />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
