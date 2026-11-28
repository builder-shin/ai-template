import { Icon } from "@astryxdesign/core/Icon";
import { List } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { extractValidSavedQueries, useListContext, useSavedQueries, useTranslate } from "ra-core";
import type { ReactNode } from "react";
import { isDeepEqual } from "../../core/isDeepEqual";
import { AddSavedQueryIconButton } from "./AddSavedQueryIconButton";
import { FilterListSection } from "./FilterListSection";
import { RemoveSavedQueryIconButton } from "./RemoveSavedQueryIconButton";
import { SavedQueryFilterListItem } from "./SavedQueryFilterListItem";

export interface SavedQueriesListProps {
  icon?: ReactNode;
}

/** 사용자가 저장한 쿼리(filter·sort·perPage)를 필터 사이드바에 보이고 저장·지우기 버튼을 둔다. */
export function SavedQueriesList({ icon = <Icon icon="ra:savedQuery" /> }: SavedQueriesListProps) {
  const translate = useTranslate();
  const { resource, filterValues, displayedFilters, sort, perPage } = useListContext();
  const [savedQueries] = useSavedQueries(resource);
  const validSavedQueries = extractValidSavedQueries(savedQueries);
  const hasSavedCurrentFilterValue = validSavedQueries.some((savedQuery) =>
    isDeepEqual(savedQuery.value, { filter: filterValues, sort, perPage, displayedFilters }),
  );
  const hasFilterValues = !isDeepEqual(filterValues, {});
  const help = translate("ra.saved_queries.help");

  // react-admin은 버튼을 FilterList 머리 오른쪽에 띄운다. 여기서는 머리 줄 끝에 둔다.
  return (
    <VStack gap={1}>
      <HStack hAlign="between" vAlign="center">
        <FilterListSection label="ra.saved_queries.label" icon={icon} />
        {hasSavedCurrentFilterValue ? (
          <RemoveSavedQueryIconButton />
        ) : hasFilterValues ? (
          <AddSavedQueryIconButton />
        ) : (
          <Tooltip content={help}>
            <Icon icon="info" color="disabled" label={help} />
          </Tooltip>
        )}
      </HStack>
      <List density="compact">
        {validSavedQueries.map((savedQuery, index) => (
          <SavedQueryFilterListItem key={index} label={savedQuery.label} value={savedQuery.value} />
        ))}
      </List>
    </VStack>
  );
}
