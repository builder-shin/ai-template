import { DataTable, List, RowActions } from "@/admin";

export function PermissionList() {
  return (
    <List sort={{ field: "id", order: "ASC" }} exporter={false}>
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="id" />
        <DataTable.Col source="group" disableSort />
        <DataTable.Col source="description" disableSort />
        <DataTable.Col>
          <RowActions />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
