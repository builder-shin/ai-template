import {
  DataTable,
  DateField,
  List,
  NumberField,
  ReferenceField,
  ReferenceInput,
  SearchInput,
  SelectField,
  SelectInput,
} from "@/admin";
import { statusChoices } from "./resource";

export const sizeOptions = {
  style: "unit",
  unit: "byte",
  notation: "compact",
  unitDisplay: "narrow",
} as const;

const filters = [
  <SearchInput key="q" source="q" alwaysOn />,
  <SelectInput key="status" source="status" choices={statusChoices} />,
  <ReferenceInput key="ownerId" source="ownerId" reference="users" />,
];

export function FileList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }}>
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="filename" />
        <DataTable.Col source="contentType" disableSort />
        <DataTable.Col source="size">
          <NumberField source="size" options={sizeOptions} />
        </DataTable.Col>
        <DataTable.Col source="status" disableSort>
          <SelectField source="status" choices={statusChoices} />
        </DataTable.Col>
        <DataTable.Col source="ownerId" disableSort>
          <ReferenceField source="ownerId" reference="users" />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
      </DataTable>
    </List>
  );
}
