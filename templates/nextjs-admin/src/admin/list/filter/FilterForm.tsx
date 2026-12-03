import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import {
  FilterContext,
  FilterLiveForm,
  useFilterContext,
  useListContext,
  useResourceContext,
  useTranslate,
} from "ra-core";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { FilterButton } from "./FilterButton";
import { FilterChip } from "./FilterChip";

export { FilterChip, type FilterChipProps } from "./FilterChip";

export interface FilterFormProps {
  className?: string;
  filters?: ReactNode[];
  resource?: string;
}

type FilterElement = ReactElement<{ source: string; alwaysOn?: boolean; defaultValue?: unknown }>;

const emptyRecord = {};
const noFilters: ReactNode[] = [];

/** 목록 위 필터 입력. FilterLiveForm 안에 FilterFormBase를 그린다. */
export function FilterForm({ className, filters: filtersProp, resource }: FilterFormProps) {
  const filters = useFilterContext() || filtersProp;
  return (
    <FilterLiveForm>
      <HStack
        className={["RaFilterForm", className].filter(Boolean).join(" ")}
        gap={2}
        vAlign="end"
        wrap="wrap"
      >
        <FilterFormBase {...(filters ? { filters } : {})} {...(resource ? { resource } : {})} />
      </HStack>
    </FilterLiveForm>
  );
}

export type FilterFormBaseProps = FilterFormProps;

/**
 * 도구 줄의 필터. alwaysOn은 입력을 바로, 나머지는 하나에 칩 하나(FilterChip)로 그리고
 * 끝에 저장한 검색 메뉴를 둔다. 폼은 부모가 준다.
 */
export function FilterFormBase(props: FilterFormBaseProps) {
  const { filters } = props;
  const resource = useResourceContext(props);
  const { hideFilter } = useListContext();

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

  const handleHide = useCallback(
    (event: MouseEvent<HTMLElement>) => hideFilter(event.currentTarget.dataset.key ?? ""),
    [hideFilter],
  );

  const elements = (filters ?? []).filter((filter): filter is FilterElement =>
    isValidElement<FilterElement["props"]>(filter),
  );
  const key = (filter: FilterElement) => filter.key ?? filter.props.source;

  return (
    <>
      {elements
        .filter((filter) => filter.props.alwaysOn)
        .map((filter) => (
          <FilterFormInput
            key={key(filter)}
            filterElement={filter}
            handleHide={handleHide}
            {...(resource ? { resource } : {})}
          />
        ))}
      {elements
        .filter((filter) => !filter.props.alwaysOn)
        .map((filter) => (
          <FilterChip key={key(filter)} input={filter} />
        ))}
      {/* 칩이 필터를 맡으므로 FilterButton 메뉴에는 저장한 검색과 모두 지우기만 남긴다. */}
      <FilterContext.Provider value={noFilters}>
        <FilterButton
          label="ra.saved_queries.label"
          disableSaveQuery={!resource}
          {...(resource ? { resource } : {})}
        />
      </FilterContext.Provider>
    </>
  );
}

export interface FilterFormInputProps {
  className?: string;
  filterElement: ReactElement;
  handleHide: (event: MouseEvent<HTMLElement>) => void;
  resource?: string;
}

/** 필터 입력 하나와, alwaysOn이 아니면 숨기기 버튼 */
export function FilterFormInput(props: FilterFormInputProps) {
  const { className, filterElement, handleHide } = props;
  const filter = filterElement as FilterElement;
  const resource = useResourceContext(props);
  const translate = useTranslate();
  return (
    <HStack
      className={["filter-field", className].filter(Boolean).join(" ")}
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
          className="hide-filter"
          data-key={filter.props.source}
          icon={<Icon icon="close" />}
          label={translate("ra.action.remove_filter")}
          onClick={handleHide}
          size="sm"
          variant="ghost"
        />
      )}
    </HStack>
  );
}
