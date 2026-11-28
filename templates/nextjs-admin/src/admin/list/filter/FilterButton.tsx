import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useFilterContext,
  useListContext,
  useResourceContext,
  useTranslate,
  useTranslateLabel,
} from "ra-core";
import { isValidElement, type ReactElement, type ReactNode } from "react";

export interface FilterButtonProps {
  className?: string;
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

/** alwaysOn이 아닌 필터를 보이게 하거나 숨기는 메뉴. 저장한 쿼리는 없다. */
export function FilterButton({
  className,
  filters: filtersProp,
  label = "ra.action.add_filter",
  ...props
}: FilterButtonProps) {
  const filters = useFilterContext() || filtersProp;
  const resource = useResourceContext(props);
  const translate = useTranslate();
  const {
    displayedFilters = {},
    filterValues,
    setFilters,
    showFilter,
    hideFilter,
  } = useListContext();
  if (filters === undefined) {
    throw new Error("The <FilterButton> component requires the <List filters> prop to be set");
  }
  const togglable = filters.filter(
    (filter): filter is FilterElement =>
      isValidElement<FilterElement["props"]>(filter) && !filter.props.alwaysOn,
  );
  const hasFilterValues = Object.keys(filterValues).length > 0;
  if (togglable.length === 0 && !hasFilterValues) return null;

  return (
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
          onShow={({ source, defaultValue }) =>
            showFilter(source, defaultValue === "" ? undefined : defaultValue)
          }
          onHide={({ source }) => hideFilter(source)}
          {...(resource ? { resource } : {})}
        />
      ))}
      {hasFilterValues && <DropdownMenuDivider />}
      {hasFilterValues && (
        <DropdownMenuItem
          icon="close"
          label={translate("ra.action.remove_all_filters", { _: "Remove all filters" })}
          onClick={() => setFilters({}, {})}
        />
      )}
    </DropdownMenu>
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

/** FilterButton 메뉴의 필터 한 줄. 보이는 필터는 끝에 체크 표시다. */
export function FilterButtonMenuItem(props: FilterButtonMenuItemProps) {
  const { displayed, onHide, onShow } = props;
  const filter = props.filter as FilterElement;
  const { source, defaultValue, disabled } = filter.props;
  const resource = useResourceContext(props);
  const translateLabel = useTranslateLabel();
  return (
    <DropdownMenuItem
      label={translateLabel({
        ...(typeof filter.props.label === "string" ? { label: filter.props.label } : {}),
        ...(resource ? { resource } : {}),
        source,
      })}
      onClick={() => (displayed ? onHide({ source }) : onShow({ source, defaultValue }))}
      isDisabled={!!disabled}
      {...(displayed ? { endContent: <Icon icon="check" /> } : {})}
    />
  );
}
