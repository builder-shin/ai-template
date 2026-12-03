import {
  CanAccess,
  DataTable,
  DateField,
  List,
  ReferenceField,
  RowActions,
  SearchInput,
  SelectInput,
  StatusField,
} from "@/admin";
import { statusChoices } from "./choices";

// gen:resource: 고칠 곳 — 필터와 목록 열을 계약 속성·선언의 filters·sort로 바꾼다
const filters = [
  <SearchInput key="q" source="q" alwaysOn />,
  <SelectInput key="status" source="status" choices={statusChoices} />,
];

export function PostList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }}>
      <DataTable>
        <DataTable.Col source="title" />
        <DataTable.Col source="status" disableSort>
          <StatusField source="status" choices={statusChoices} />
        </DataTable.Col>
        {/* 참조 열은 참조 리소스를 읽을 수 있을 때만 그린다. 없으면 칸마다 오류 아이콘이 뜬다. */}
        <CanAccess action="list" resource="users">
          <DataTable.Col source="authorId" disableSort>
            <ReferenceField source="authorId" reference="users" link={false} />
          </DataTable.Col>
        </CanAccess>
        <DataTable.Col source="createdAt" field={DateField} />
        <DataTable.Col source="publishedAt" field={DateField} />
        <DataTable.Col>
          <RowActions />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
