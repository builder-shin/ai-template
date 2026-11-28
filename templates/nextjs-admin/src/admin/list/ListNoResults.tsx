import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  useGetResourceLabel,
  useListContextWithProps,
  useResourceContext,
  useTranslate,
} from "ra-core";

export interface ListNoResultsProps {
  className?: string;
  filterValues?: Record<string, unknown>;
  resource?: string;
  setFilters?: (filters: Record<string, unknown>, filterTypes?: string[]) => void;
}

/** 목록 결과가 0건일 때. 필터가 있으면 필터 지우기를 붙인다. */
export function ListNoResults({ className, ...props }: ListNoResultsProps) {
  const translate = useTranslate();
  const resource = useResourceContext(props);
  const { filterValues, setFilters } = useListContextWithProps(props);
  const getResourceLabel = useGetResourceLabel();
  if (!resource) throw new Error("<ListNoResults> must be used inside a <List> component");
  const name = getResourceLabel(resource, 0);
  if (filterValues && setFilters && Object.keys(filterValues).length > 0) {
    return (
      <HStack className={className} gap={2} vAlign="center" wrap="wrap">
        <Text>
          {translate("ra.navigation.no_filtered_results", {
            resource,
            name,
            _: "No results found with the current filters.",
          })}
        </Text>
        <Button
          label={translate("ra.navigation.clear_filters", { _: "Clear filters" })}
          onClick={() => setFilters({}, [])}
        />
      </HStack>
    );
  }
  return (
    <Text className={className}>
      {translate("ra.navigation.no_results", { resource, name, _: "No results found." })}
    </Text>
  );
}
