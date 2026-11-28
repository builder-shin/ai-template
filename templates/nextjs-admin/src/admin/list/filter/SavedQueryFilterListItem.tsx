import { Icon } from "@astryxdesign/core/Icon";
import { ListItem } from "@astryxdesign/core/List";
import { useListContext, type SavedQuery } from "ra-core";
import { memo } from "react";
import { isDeepEqual } from "../../core/isDeepEqual";

export interface SavedQueryFilterListItemProps extends SavedQuery {
  className?: string;
}

/** 저장한 쿼리 한 줄. 누르면 그 filter를 걸고, 고른 상태에서 누르면 필터를 비운다. */
export const SavedQueryFilterListItem = memo(
  function SavedQueryFilterListItem({ className, label, value }: SavedQueryFilterListItemProps) {
    const { filterValues, sort, perPage, displayedFilters, setFilters, setPage } = useListContext();
    const isSelected = isDeepEqual(value, {
      filter: filterValues,
      sort,
      perPage,
      displayedFilters,
    });
    // react-admin처럼 filter·displayedFilters만 바꾸고 첫 쪽으로 간다.
    const toggleFilter = () => {
      if (isSelected) setFilters({}, {});
      else setFilters(value.filter, value.displayedFilters);
      setPage(1);
    };
    return (
      <ListItem
        {...(className ? { className } : {})}
        label={label}
        // react-admin의 끝 취소 버튼은 행과 같은 일을 하므로 표시만 한다.
        endContent={isSelected ? <Icon icon="ra:clear" /> : undefined}
        isSelected={isSelected}
        onClick={toggleFilter}
      />
    );
  },
  (prev, next) => prev.label === next.label && isDeepEqual(prev.value, next.value),
);
