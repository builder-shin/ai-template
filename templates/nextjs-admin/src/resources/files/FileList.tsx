import {
  DataTable,
  DateField,
  defaultExporter,
  List,
  NumberField,
  ReferenceField,
  ReferenceInput,
  RowActions,
  SearchInput,
  SelectInput,
  StatusField,
  type Exporter,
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

/** 서명 URL(meta.downloadUrl·meta.upload)은 그 자체로 내려받기·올리기 권한이라 CSV에 싣지 않는다. */
export const exporter: Exporter = (records, ...rest) =>
  defaultExporter(
    records.map(({ meta: _meta, ...record }) => record),
    ...rest,
  );

export function FileList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }} exporter={exporter}>
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="filename" />
        <DataTable.Col source="contentType" disableSort />
        <DataTable.Col source="size">
          <NumberField source="size" options={sizeOptions} />
        </DataTable.Col>
        <DataTable.Col source="status" disableSort>
          <StatusField source="status" choices={statusChoices} />
        </DataTable.Col>
        <DataTable.Col source="ownerId" disableSort>
          <ReferenceField source="ownerId" reference="users" />
        </DataTable.Col>
        <DataTable.Col source="createdAt" field={DateField} />
        <DataTable.Col>
          <RowActions />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
