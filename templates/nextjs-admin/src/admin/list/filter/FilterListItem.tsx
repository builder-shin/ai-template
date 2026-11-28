import { Icon } from "@astryxdesign/core/Icon";
import { ListItem } from "@astryxdesign/core/List";
import { shallowEqual, useEvent, useListFilterContext, useTranslate } from "ra-core";
import { memo, type ReactNode } from "react";

type Filters = Record<string, unknown>;

export interface FilterListItemProps {
  className?: string;
  icon?: ReactNode;
  // 메서드 문법이라 좁은 인자 타입의 사용자 함수도 받는다(react-admin은 any다).
  isSelected?(value: Filters, filters: Filters): boolean;
  label: ReactNode;
  toggleFilter?(value: Filters, filters: Filters): Filters;
  value: Filters;
}

// lodash matches(pickBy(value, defined))와 같다: undefined가 아닌 값이 모두 깊게 같으면 고른 것이다.
// 배열은 lodash처럼 순서와 상관없이 value의 항목을 모두 담으면 맞는다. 후보는 한 번씩만 쓴다.
const isMatch = (filters: unknown, value: unknown): boolean => {
  if (value === filters) return true;
  if (typeof value !== "object" || value === null) return false;
  if (typeof filters !== "object" || filters === null) return false;
  if (Array.isArray(value) || Array.isArray(filters)) {
    if (!Array.isArray(value) || !Array.isArray(filters) || filters.length < value.length)
      return false;
    const used = new Set<number>();
    return value.every((item) => {
      const index = filters.findIndex((candidate, at) => !used.has(at) && isMatch(candidate, item));
      used.add(index);
      return index >= 0;
    });
  }
  return Object.entries(value).every(
    ([key, item]) => item === undefined || isMatch((filters as Filters)[key], item),
  );
};

const defaultIsSelected = (value: Filters, filters: Filters) => isMatch(filters, value);

const defaultToggleFilter = (value: Filters, filters: Filters) => {
  if (!defaultIsSelected(value, filters)) return { ...filters, ...value };
  const keysToRemove = Object.keys(value);
  return Object.fromEntries(Object.entries(filters).filter(([key]) => !keysToRemove.includes(key)));
};

/** 누르면 value를 필터에 합치고, 고른 상태에서 누르면 그 키를 뺀다. */
export const FilterListItem = memo(
  function FilterListItem({
    className,
    icon,
    isSelected: getIsSelected = defaultIsSelected,
    label,
    toggleFilter: userToggleFilter = defaultToggleFilter,
    value,
  }: FilterListItemProps) {
    const { filterValues, setFilters } = useListFilterContext();
    const translate = useTranslate();
    const toggleFilter = useEvent(userToggleFilter);
    const isSelected = getIsSelected(value, filterValues);
    return (
      <ListItem
        {...(className ? { className } : {})}
        label={typeof label === "string" ? translate(label, { _: label }) : label}
        startContent={icon}
        // 고른 항목은 aria-current(Astryx isSelected)와 끝의 체크 표시다.
        endContent={isSelected ? <Icon icon="ra:true" /> : undefined}
        isSelected={isSelected}
        data-selected={isSelected ? "true" : "false"}
        onClick={() => setFilters(toggleFilter(value, filterValues))}
      />
    );
  },
  (prev, next) => prev.label === next.label && shallowEqual(prev.value, next.value),
);
