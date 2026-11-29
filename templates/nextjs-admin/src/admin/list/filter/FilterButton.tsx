import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import {
  extractValidSavedQueries,
  useFilterContext,
  useListContext,
  useNavigate,
  useResourceContext,
  useSavedQueries,
  useTranslate,
  useTranslateLabel,
} from "ra-core";
import { isValidElement, useState, type ReactElement, type ReactNode } from "react";
import { isDeepEqual } from "../../core/isDeepEqual";
import { AddSavedQueryDialog } from "./AddSavedQueryDialog";
import { RemoveSavedQueryDialog } from "./RemoveSavedQueryDialog";

export interface FilterButtonProps {
  className?: string;
  disableSaveQuery?: boolean;
  filters?: ReactNode[];
  label?: string;
  resource?: string;
}

type FilterElement = ReactElement<{
  source: string;
  alwaysOn?: boolean;
  defaultValue?: unknown;
  label?: ReactNode;
  disabled?: boolean;
}>;

// @marmelab/query-string stringify 대신 쓴다. undefined 값은 뺀다.
const toSearch = (params: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, String(value)]],
    ),
  ).toString();

/** alwaysOn이 아닌 필터를 보이게 하거나 숨기고, 저장한 쿼리를 적용·저장·지우는 메뉴 */
export function FilterButton({
  className,
  disableSaveQuery,
  filters: filtersProp,
  label = "ra.action.add_filter",
  ...props
}: FilterButtonProps) {
  const filters = useFilterContext() || filtersProp;
  const resource = useResourceContext(props);
  const translate = useTranslate();
  if (!resource && !disableSaveQuery) {
    throw new Error(
      "<FilterButton> must be called inside a ResourceContextProvider, or must provide a resource prop",
    );
  }
  const [savedQueries] = useSavedQueries(resource || "");
  const navigate = useNavigate();
  const {
    displayedFilters = {},
    filterValues,
    perPage,
    setFilters,
    showFilter,
    hideFilter,
    sort,
  } = useListContext();
  const [addSavedQueryDialogOpen, setAddSavedQueryDialogOpen] = useState(false);
  const [removeSavedQueryDialogOpen, setRemoveSavedQueryDialogOpen] = useState(false);
  const hasFilterValues = !isDeepEqual(filterValues, {});
  const validSavedQueries = extractValidSavedQueries(savedQueries);
  const isCurrentQuery = (value: unknown) =>
    isDeepEqual(value, { filter: filterValues, sort, perPage, displayedFilters });
  const hasSavedCurrentQuery = validSavedQueries.some((savedQuery) =>
    isCurrentQuery(savedQuery.value),
  );
  if (filters === undefined) {
    throw new Error("The <FilterButton> component requires the <List filters> prop to be set");
  }
  const togglable = filters.filter(
    (filter): filter is FilterElement =>
      isValidElement<FilterElement["props"]>(filter) && !filter.props.alwaysOn,
  );
  if (togglable.length === 0 && validSavedQueries.length === 0 && !hasFilterValues) return null;

  return (
    <>
      <DropdownMenu
        button={{
          label: translate(label, { _: label }),
          icon: <Icon icon="funnel" />,
          variant: "ghost",
          ...(className ? { className } : {}),
        }}
      >
        {togglable.map((filter) => (
          <FilterButtonMenuItem
            key={filter.props.source}
            filter={filter}
            displayed={!!displayedFilters[filter.props.source]}
            onShow={({ source, defaultValue }) => {
              showFilter(source, defaultValue === "" ? undefined : defaultValue);
              // react-admin처럼 새로 보인 필터 입력은 자기가 막 보였는지 모르므로 여기서 초점을 준다.
              setTimeout(() => {
                document.querySelector<HTMLInputElement>(`input[name='${source}']`)?.focus();
              }, 50);
            }}
            onHide={({ source }) => hideFilter(source)}
            {...(resource ? { resource } : {})}
          />
        ))}
        {(hasFilterValues || validSavedQueries.length > 0) && <DropdownMenuDivider />}
        {validSavedQueries.map((savedQuery, index) =>
          isCurrentQuery(savedQuery.value) ? (
            <DropdownMenuItem
              key={index}
              icon="ra:savedQueryRemove"
              label={translate("ra.saved_queries.remove_label_with_name", {
                _: 'Remove query "%{name}"',
                name: savedQuery.label,
              })}
              onClick={() => setRemoveSavedQueryDialogOpen(true)}
            />
          ) : (
            <DropdownMenuItem
              key={index}
              icon="ra:savedQuery"
              label={savedQuery.label}
              onClick={() =>
                navigate({
                  search: toSearch({
                    filter: JSON.stringify(savedQuery.value.filter),
                    sort: savedQuery.value.sort?.field,
                    order: savedQuery.value.sort?.order,
                    page: 1,
                    perPage: savedQuery.value.perPage,
                    displayedFilters: JSON.stringify(savedQuery.value.displayedFilters),
                  }),
                })
              }
            />
          ),
        )}
        {hasFilterValues && !hasSavedCurrentQuery && !disableSaveQuery && (
          <DropdownMenuItem
            icon="ra:savedQueryAdd"
            label={translate("ra.saved_queries.new_label", { _: "Save current query..." })}
            onClick={() => setAddSavedQueryDialogOpen(true)}
          />
        )}
        {hasFilterValues && (
          <DropdownMenuItem
            icon="close"
            label={translate("ra.action.remove_all_filters", { _: "Remove all filters" })}
            onClick={() => setFilters({}, {})}
          />
        )}
      </DropdownMenu>
      {!disableSaveQuery && (
        <>
          <AddSavedQueryDialog
            open={addSavedQueryDialogOpen}
            onClose={() => setAddSavedQueryDialogOpen(false)}
          />
          <RemoveSavedQueryDialog
            open={removeSavedQueryDialogOpen}
            onClose={() => setRemoveSavedQueryDialogOpen(false)}
          />
        </>
      )}
    </>
  );
}

export interface FilterButtonMenuItemProps {
  /** react-admin처럼 받기만 한다. 첫 항목 초점은 Astryx 메뉴가 맡는다. */
  autoFocus?: boolean;
  displayed: boolean;
  filter: ReactElement;
  onHide: (params: { source: string }) => void;
  onShow: (params: { source: string; defaultValue: unknown }) => void;
  resource?: string;
}

/** FilterButton 메뉴의 필터 한 줄. react-admin처럼 menuitemcheckbox이고 보이는 필터는 aria-checked다. */
export function FilterButtonMenuItem(props: FilterButtonMenuItemProps) {
  const { displayed, onHide, onShow } = props;
  const filter = props.filter as FilterElement;
  const { source, defaultValue, disabled } = filter.props;
  const resource = useResourceContext(props);
  const translateLabel = useTranslateLabel();
  return (
    <DropdownMenuCheckboxItem
      label={translateLabel({
        ...(typeof filter.props.label === "string" ? { label: filter.props.label } : {}),
        ...(resource ? { resource } : {}),
        source,
      })}
      value={displayed}
      onChange={() => (displayed ? onHide({ source }) : onShow({ source, defaultValue }))}
      isDisabled={!!disabled}
      // react-admin처럼 고르면 메뉴를 닫는다(체크 항목의 Astryx 기본은 열어 둔다).
      hasCloseOnSelect
    />
  );
}
