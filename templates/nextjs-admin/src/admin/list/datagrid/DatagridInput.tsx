import { VStack } from "@astryxdesign/core/Stack";
import {
  FilterContext,
  ListContextProvider,
  sanitizeInputRestProps,
  useChoicesContext,
  useInput,
  type ChoicesProps,
  type Identifier,
  type ListControllerResult,
} from "ra-core";
import { cloneElement, useMemo, type ReactElement, type ReactNode } from "react";
import { InputHelperText } from "../../input/InputHelperText";
import type { CommonInputProps } from "../../input/TextInput";
import { Pagination } from "../Pagination";
import { FilterButton } from "../filter/FilterButton";
import { FilterForm } from "../filter/FilterForm";
import { joinClass } from "../datatable/DataTableCell";
import { Datagrid, type DatagridProps } from "./Datagrid";

export type DatagridInputProps = Omit<CommonInputProps, "source" | "readOnly" | "disabled"> &
  Omit<ChoicesProps, "disableValue"> &
  Omit<DatagridProps, "resource"> & {
    children?: ReactNode;
    filters?: ReactElement | ReactElement[];
    pagination?: ReactElement | false;
    source?: string;
  };

const defaultPagination = <Pagination />;

/** 선택지를 Datagrid로 보이고 행 선택(id 배열)을 입력 값으로 쓴다. */
export function DatagridInput(props: DatagridInputProps) {
  const {
    choices,
    className,
    pagination = defaultPagination,
    filters,
    source: sourceProp,
    resource: resourceProp,
    ...rest
  } = props;
  const {
    allChoices: _all,
    availableChoices,
    selectedChoices: _selected,
    error: fetchError,
    source,
    ...choicesContext
  } = useChoicesContext({
    ...(choices ? { choices } : {}),
    ...(resourceProp ? { resource: resourceProp } : {}),
    ...(sourceProp ? { source: sourceProp } : {}),
  });
  const { field, fieldState } = useInput({ ...props, ...choicesContext, source });
  const error = fieldState.error?.message || fetchError?.message;
  // 값이 아직 없으면 useInput 기본 format이 ''를 준다. 빈 선택으로 읽는다.
  const value = useMemo<Identifier[]>(
    () => (Array.isArray(field.value) ? field.value : []),
    [field.value],
  );

  const listContext = useMemo(
    () => ({
      ...choicesContext,
      data: availableChoices,
      total: availableChoices?.length,
      error: null,
      onSelect: (ids: Identifier[]) => field.onChange(ids),
      onToggleItem: (id: Identifier) =>
        field.onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]),
      onUnselectItems: () => field.onChange([]),
      selectedIds: value,
    }),
    [availableChoices, choicesContext, field, value],
  );

  return (
    <VStack className={joinClass("ra-input", `ra-input-${source}`, className)} gap={1}>
      <ListContextProvider value={listContext as unknown as ListControllerResult}>
        {filters ? (
          Array.isArray(filters) ? (
            <FilterContext.Provider value={filters}>
              <FilterForm />
              <FilterButton />
            </FilterContext.Provider>
          ) : (
            <>
              {cloneElement(filters as ReactElement<{ context?: string }>, { context: "form" })}
              {cloneElement(filters as ReactElement<{ context?: string }>, { context: "button" })}
            </>
          )
        ) : null}
        {!error && (
          <>
            {/* react-admin처럼 입력 props(label·validate·onChange 등)는 Datagrid로 넘기지 않는다. */}
            <Datagrid {...(sanitizeInputRestProps(rest) as DatagridProps)} />
            {pagination !== false && pagination}
          </>
        )}
        <InputHelperText {...(error ? { error } : {})} />
      </ListContextProvider>
    </VStack>
  );
}
