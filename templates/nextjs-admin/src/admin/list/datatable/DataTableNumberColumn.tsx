import { genericMemo, type ExtractRecordPaths, type HintedString } from "ra-core";
import { NumberField } from "../../field/NumberField";
import { DataTableColumn, type DataTableColumnProps } from "./DataTableColumn";

export interface DataTableNumberColumnProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends DataTableColumnProps<RecordType> {
  source: HintedString<ExtractRecordPaths<RecordType>>;
  locales?: string | string[];
  options?: Intl.NumberFormatOptions;
}

/** 머리와 값을 오른쪽에 두고 값을 NumberField로 그리는 열. */
function DataTableNumberColumnImpl<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
>({ source, options, locales, ...rest }: DataTableNumberColumnProps<RecordType>) {
  return (
    <DataTableColumn<RecordType> source={source} {...rest} align="right">
      <NumberField
        source={source as string}
        {...(options ? { options } : {})}
        {...(locales ? { locales } : {})}
      />
    </DataTableColumn>
  );
}

export const DataTableNumberColumn = genericMemo(DataTableNumberColumnImpl);
