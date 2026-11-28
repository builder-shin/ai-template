import {
  DataTable,
  DateField,
  List,
  ReferenceField,
  SearchInput,
  SelectField,
  SelectInput,
  ShowButton,
} from "@/admin";
import { statusChoices } from "./choices";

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
          <SelectField source="status" choices={statusChoices} />
        </DataTable.Col>
        <DataTable.Col source="authorId" disableSort>
          <ReferenceField source="authorId" reference="users" link={false} />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
        <DataTable.Col source="publishedAt" field={DateField} />
        <DataTable.Col>
          <ShowButton />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
