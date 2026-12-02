import {
  DataTable,
  DateField,
  DateTimeInput,
  defaultExporter,
  FunctionField,
  Link,
  List,
  ReferenceField,
  ReferenceInput,
  RowActions,
  SelectField,
  SelectInput,
  useCanAccess,
  useCreatePath,
  useTranslate,
  type Exporter,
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

/** 대상 리소스를 볼 권한이 있으면 상세 링크, 없으면 ra ReferenceField처럼 글자만 보인다. */
function TargetLink({ record }: { record: RaRecord }) {
  const translate = useTranslate();
  const createPath = useCreatePath();
  const choice = targetTypeChoices.find((item) => item.id === record.targetType);
  const { canAccess } = useCanAccess({
    resource: choice?.id ?? "",
    action: "show",
    enabled: choice !== undefined,
  });
  if (!choice || record.targetId == null) return translate(noTargetKey);
  const text = `${translate(choice.name)} ${record.targetId}`;
  if (!canAccess) return text;
  return (
    <Link
      to={createPath({ resource: choice.id, id: record.targetId, type: "show" })}
      onClick={(event) => event.stopPropagation()}
    >
      {text}
    </Link>
  );
}

/** 대상이 계약의 리소스면 그 상세 링크, 대상이 없는 행위(없는 계정의 로그인 실패 등)면 빈 문구다. */
export function TargetField({ source = "targetId" }: { source?: string }) {
  const render = (record: RaRecord) => <TargetLink record={record} />;
  return <FunctionField source={source} render={render} />;
}

/** metadata는 상세 화면에만 보이는 보안 기록이라 CSV에 싣지 않는다. 목록 열(ipAddress 포함)은 싣는다. */
export const exporter: Exporter = (records, ...rest) =>
  defaultExporter(
    records.map(({ metadata: _metadata, ...record }) => record),
    ...rest,
  );

export function AuditLogList() {
  return (
    <List filters={filters} sort={{ field: "createdAt", order: "DESC" }} exporter={exporter}>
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
        <DataTable.Col>
          <RowActions />
        </DataTable.Col>
      </DataTable>
    </List>
  );
}
