import { useResourceContext, type RaRecord } from "ra-core";
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { DataTable, type DataTableProps } from "../DataTable";
import { DataTableColumn } from "../datatable/DataTableColumn";
import {
  DatagridBody,
  DatagridHeader,
  PureDatagridBody,
  fieldToColumnProps,
  renderSlot,
  type DatagridField,
  type DatagridSlot,
} from "./DatagridParts";

type SlotProps = { children?: ReactNode };

export interface DatagridProps<RecordType extends RaRecord = RaRecord> extends Omit<
  DataTableProps<RecordType>,
  "body" | "children" | "foot" | "head" | "storeKey"
> {
  /** 몸통 요소나 부품. 기본은 DatagridBody(optimized면 PureDatagridBody)다. */
  body?: DatagridSlot<SlotProps>;
  children?: ReactNode;
  /** 머리 요소나 부품. 기본은 DatagridHeader다. */
  header?: DatagridSlot<SlotProps>;
  optimized?: boolean;
}

// header·body가 요소여도 DataTable에는 늘 같은 부품을 넘겨 다시 마운트하지 않는다.
const SlotsContext = createContext<{
  header: DatagridSlot<SlotProps>;
  body: DatagridSlot<SlotProps>;
}>({ header: DatagridHeader, body: DatagridBody });
const HeaderSlot = (props: SlotProps) => renderSlot(useContext(SlotsContext).header, props);
const BodySlot = (props: SlotProps) => renderSlot(useContext(SlotsContext).body, props);

/**
 * react-admin Datagrid. 필드 자식을 DataTable.Col로 바꿔 DataTable로 그린다(D14).
 * null·false 자식은 건너뛰고, 필드의 label·source·sortable·sortBy·sortByOrder·textAlign이 열이 된다.
 */
export function Datagrid<RecordType extends RaRecord = RaRecord>({
  body,
  children,
  header = DatagridHeader,
  optimized = false,
  ...props
}: DatagridProps<RecordType>) {
  const resource = useResourceContext(props);
  const columns = Children.toArray(children)
    .filter(isValidElement)
    .map((field) => (
      <DataTableColumn key={field.key} {...fieldToColumnProps(field as DatagridField)}>
        {field}
      </DataTableColumn>
    ));
  const slots = useMemo(
    () => ({ header, body: body ?? (optimized ? PureDatagridBody : DatagridBody) }),
    [header, body, optimized],
  );
  return (
    <SlotsContext.Provider value={slots}>
      {/* DataTable의 열 숨김 키(<resource>.datatable)를 나누지 않는다. Datagrid는 열 선택기가 따로다. */}
      <DataTable<RecordType>
        {...props}
        storeKey={`${resource}.datagrid`}
        head={HeaderSlot}
        body={BodySlot}
      >
        {columns}
      </DataTable>
    </SlotsContext.Provider>
  );
}
