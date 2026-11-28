import {
  DataTable,
  DateField,
  DateTimeInput,
  FunctionField,
  Link,
  List,
  ReferenceField,
  ReferenceInput,
  SelectField,
  SelectInput,
  useCreatePath,
  useTranslate,
  type RaRecord,
} from "@/admin";
import { actionChoices, noTargetKey, targetTypeChoices, toIsoDateTime } from "./choices";

const filters = [
  <ReferenceInput key="actorId" source="actorId" reference="users" />,
  <SelectInput key="action" source="action" choices={actionChoices} />,
  <SelectInput key="targetType" source="targetType" choices={targetTypeChoices} />,
  <DateTimeInput key="createdFrom" source="createdFrom" parse={toIsoDateTime} />,
  <DateTimeInput key="createdTo" source="createdTo" parse={toIsoDateTime} />,
];

/** 대상이 계약의 리소스면 그 상세 링크, 대상이 없는 행위(없는 계정의 로그인 실패 등)면 빈 문구다. */
export function TargetField({ source = "targetId" }: { source?: string }) {
  const translate = useTranslate();
  const createPath = useCreatePath();
  const render = (record: RaRecord) => {
    const choice = targetTypeChoices.find((item) => item.id === record.targetType);
    if (!choice || record.targetId == null) return translate(noTargetKey);
    return (
      <Link
        to={createPath({ resource: choice.id, id: record.targetId, type: "show" })}
        onClick={(event) => event.stopPropagation()}
      >
        {`${translate(choice.name)} ${record.targetId}`}
      </Link>
    );
  };
  return <FunctionField source={source} render={render} />;
}

export function AuditLogList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }}>
      <DataTable rowClick="show" bulkActionButtons={false}>
        <DataTable.Col source="createdAt">
          <DateField source="createdAt" showTime />
        </DataTable.Col>
        <DataTable.Col source="action" disableSort>
          <SelectField source="action" choices={actionChoices} />
        </DataTable.Col>
        <DataTable.Col source="actorId" disableSort>
          <ReferenceField source="actorId" reference="users" />
        </DataTable.Col>
        <DataTable.Col source="targetId" disableSort>
          <TargetField />
        </DataTable.Col>
        <DataTable.Col source="ipAddress" disableSort />
      </DataTable>
    </List>
  );
}
