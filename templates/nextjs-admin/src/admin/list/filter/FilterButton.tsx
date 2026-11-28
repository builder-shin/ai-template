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
  const translateLabel = useTranslateLabel();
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
      {togglable.map((filter) => {
        const { source, defaultValue } = filter.props;
        const displayed = !!displayedFilters[source];
        return (
          <DropdownMenuItem
            key={source}
            label={translateLabel({
              ...(typeof filter.props.label === "string" ? { label: filter.props.label } : {}),
              ...(resource ? { resource } : {}),
              source,
            })}
            onClick={() =>
              displayed
                ? hideFilter(source)
                : showFilter(source, defaultValue === "" ? undefined : defaultValue)
            }
            {...(displayed ? { endContent: <Icon icon="check" /> } : {})}
          />
        );
      })}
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
