import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import {
  FilterLiveForm,
  useFilterContext,
  useListContext,
  useResourceContext,
  useTranslate,
} from "ra-core";
import { cloneElement, isValidElement, useEffect, type ReactElement, type ReactNode } from "react";

export interface FilterFormProps {
  className?: string;
  filters?: ReactNode[];
  resource?: string;
}

type FilterElement = ReactElement<{ source: string; alwaysOn?: boolean; defaultValue?: unknown }>;

const isEmptyValue = (value: unknown): boolean => {
  if (value === "" || value == null) return true;
  if (typeof value === "object") return Object.values(value).every(isEmptyValue);
  return false;
};

const get = (values: Record<string, unknown>, path: string) =>
  path
    .split(".")
    .reduce<unknown>((value, key) => (value as Record<string, unknown>)?.[key], values);

const emptyRecord = {};

/** 목록 위 필터 입력. alwaysOn, 보이게 한 필터, 값이 있는 필터만 그린다. */
export function FilterForm({ className, filters: filtersProp, ...props }: FilterFormProps) {
  const filters = useFilterContext() || filtersProp;
  const resource = useResourceContext(props);
  const translate = useTranslate();
  const { displayedFilters = {}, filterValues, hideFilter } = useListContext();

  useEffect(() => {
    filters?.forEach((filter) => {
      if (
        isValidElement<FilterElement["props"]>(filter) &&
        filter.props.alwaysOn &&
        filter.props.defaultValue
      ) {
        throw new Error(
          "Cannot use alwaysOn and defaultValue on a filter input. Please set the filterDefaultValues props on the <List> element instead.",
        );
      }
    });
  }, [filters]);

  const displayedOrder = Object.keys(displayedFilters).filter((source) => displayedFilters[source]);
  const rank = (filter: FilterElement) =>
    filter.props.alwaysOn ? -1 : displayedOrder.indexOf(filter.props.source);
  const shown = (filters ?? [])
    .filter(
      (filter): filter is FilterElement =>
        isValidElement<FilterElement["props"]>(filter) &&
        (!!filter.props.alwaysOn ||
          !!displayedFilters[filter.props.source] ||
          !isEmptyValue(get(filterValues, filter.props.source))),
    )
    .sort((a, b) => rank(a) - rank(b));

  return (
    <FilterLiveForm>
      <HStack className={className} gap={2} vAlign="end" wrap="wrap">
        {shown.map((filter) => (
          <HStack
            key={filter.key ?? filter.props.source}
            gap={1}
            vAlign="end"
            data-source={filter.props.source}
          >
            {cloneElement(filter as ReactElement<Record<string, unknown>>, {
              resource,
              record: emptyRecord,
              helperText: false,
              // 기본값은 FilterLiveForm이 이미 넣었다.
              defaultValue: undefined,
            })}
            {!filter.props.alwaysOn && (
              <IconButton
                icon={<Icon icon="close" />}
                label={translate("ra.action.remove_filter")}
                onClick={() => hideFilter(filter.props.source)}
                size="sm"
                variant="ghost"
              />
            )}
          </HStack>
        ))}
      </HStack>
    </FilterLiveForm>
  );
}
