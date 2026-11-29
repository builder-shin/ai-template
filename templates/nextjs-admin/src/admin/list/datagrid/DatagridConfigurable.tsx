import {
  usePreference,
  useResourceContext,
  useSetInspectorTitle,
  useStore,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { Children, isValidElement, useEffect } from "react";
import { Configurable, useRegionCustomizeLabel } from "../../preferences/Configurable";
import { FieldsSelector } from "../../preferences/FieldsSelector";
import { Datagrid, type DatagridProps } from "./Datagrid";
import type { DatagridField } from "./DatagridParts";

export interface DatagridConfigurableProps<
  RecordType extends RaRecord = RaRecord,
> extends DatagridProps<RecordType> {
  /** preference 키. 기본은 `<resource>.datagrid`이다. */
  preferenceKey?: string;
  /** 처음에 숨길 열의 source */
  omit?: string[];
}

export interface ConfigurableDatagridColumn {
  index: string;
  source?: string;
  label?: string;
}

const EMPTY_ARRAY: never[] = [];

function DatagridEditor() {
  useSetInspectorTitle("ra.configurable.Datagrid.title", { _: "Datagrid" });
  return <FieldsSelector name="columns" availableName="availableColumns" />;
}

/** 편집 모드와 SelectColumnsButton으로 열을 숨기고 순서를 바꿀 수 있는 Datagrid. */
export function DatagridConfigurable<RecordType extends RaRecord = RaRecord>({
  preferenceKey,
  omit,
  ...props
}: DatagridConfigurableProps<RecordType>) {
  if (props.optimized) {
    throw new Error("DatagridConfigurable does not support the optimized prop");
  }
  const translate = useTranslate();
  const resource = useResourceContext(props);
  const finalPreferenceKey = preferenceKey || `${resource}.datagrid`;
  const openButtonLabel = useRegionCustomizeLabel(
    "ra.configurable.Datagrid.title",
    "Datagrid",
    resource,
  );
  const [availableColumns, setAvailableColumns] = useStore<ConfigurableDatagridColumn[]>(
    `preferences.${finalPreferenceKey}.availableColumns`,
    EMPTY_ARRAY,
  );
  const [, setOmit] = useStore<string[] | undefined>(
    `preferences.${finalPreferenceKey}.omit`,
    omit,
  );

  useEffect(() => {
    // 첫 렌더나 preference를 지운 뒤에 열 목록을 다시 적는다. 직렬화하므로 요소 label은 남기지 않는다.
    const columns = Children.toArray(props.children)
      .filter(isValidElement)
      .map((child, index) => {
        const { source, label } = (child as DatagridField).props;
        return {
          index: String(index),
          source,
          label:
            label && typeof label === "string"
              ? label
              : source
                ? undefined
                : translate("ra.configurable.Datagrid.unlabeled", {
                    column: index,
                    _: "Unlabeled column #%{column}",
                  }),
        } as ConfigurableDatagridColumn;
      });
    if (columns.length !== availableColumns.length) {
      setAvailableColumns(columns);
      setOmit(omit);
    }
  }, [availableColumns]); // eslint-disable-line react-hooks/exhaustive-deps -- 사유: react-admin처럼 목록이 바뀔 때만 다시 적는다.

  return (
    <Configurable
      editor={<DatagridEditor />}
      preferenceKey={finalPreferenceKey}
      openButtonLabel={openButtonLabel}
    >
      <DatagridWithPreferences<RecordType> {...props} />
    </Configurable>
  );
}

function DatagridWithPreferences<RecordType extends RaRecord>({
  children,
  ...props
}: DatagridProps<RecordType>) {
  const [availableColumns] = usePreference<ConfigurableDatagridColumn[]>(
    "availableColumns",
    EMPTY_ARRAY,
  );
  const [omit] = usePreference<string[]>("omit", EMPTY_ARRAY);
  const [columns] = usePreference<string[] | undefined>(
    "columns",
    availableColumns
      .filter((column) => (column.source ? !omit?.includes(column.source) : true))
      .map((column) => column.index),
  );
  const childrenArray = Children.toArray(children);
  return (
    <Datagrid<RecordType> {...props}>
      {columns === undefined ? children : columns.map((index) => childrenArray[Number(index)])}
    </Datagrid>
  );
}
