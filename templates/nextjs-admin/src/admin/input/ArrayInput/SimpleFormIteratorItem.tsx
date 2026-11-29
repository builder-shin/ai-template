import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  SimpleFormIteratorItemBase,
  useRecordContext,
  type RaRecord,
  type SimpleFormIteratorDisableRemoveFunction,
  type SimpleFormIteratorItemBaseProps,
} from "ra-core";
import { memo, type ReactNode } from "react";
import { RemoveItemButton } from "./RemoveItemButton";
import { ReOrderButtons } from "./ReOrderButtons";

export type SimpleFormIteratorGetItemLabelFunc = (index: number) => string | ReactNode;

export type SimpleFormIteratorItemProps = SimpleFormIteratorItemBaseProps & {
  children?: ReactNode;
  disabled?: boolean | undefined;
  disableRemove?: boolean | SimpleFormIteratorDisableRemoveFunction | undefined;
  disableReordering?: boolean | undefined;
  getItemLabel?: boolean | SimpleFormIteratorGetItemLabelFunc | undefined;
  inline?: boolean | undefined;
  removeButton?: ReactNode;
  reOrderButtons?: ReactNode;
};

/**
 * 배열의 한 항목. Card 안에 순번·입력·버튼을 한 줄로 둔다.
 * react-admin과 같이 memo로 감싸 SimpleFormIterator가 다시 그려도 바뀌지 않은 항목은 그대로 둔다.
 * `RaSimpleFormIterator-*` class와 hover·작은 화면 배치는 src/app/admin.css가 맡는다.
 */
export const SimpleFormIteratorItem = memo(function SimpleFormIteratorItem(
  props: SimpleFormIteratorItemProps,
) {
  const {
    children,
    disabled,
    disableReordering,
    disableRemove,
    getItemLabel,
    index,
    inline,
    removeButton = <RemoveItemButton />,
    reOrderButtons = <ReOrderButtons />,
  } = props;
  const record = useRecordContext(props);
  if (!record) {
    throw new Error("SimpleFormIteratorItem must be used in a RecordContextProvider.");
  }
  const removeDisabled = (item: RaRecord) =>
    typeof disableRemove === "boolean" ? disableRemove : disableRemove && disableRemove(item);
  const label = typeof getItemLabel === "function" ? getItemLabel(index) : getItemLabel;
  const Inputs = inline ? HStack : VStack;
  return (
    <SimpleFormIteratorItemBase {...props}>
      <Card role="listitem" padding={2}>
        <HStack gap={2} vAlign="start" className="RaSimpleFormIterator-line">
          {label != null && label !== false && label !== true && (
            <Text type="supporting" className="RaSimpleFormIterator-index">
              {label}
            </Text>
          )}
          <Inputs
            gap={inline ? 2 : 0}
            wrap={inline ? "wrap" : "nowrap"}
            className={["RaSimpleFormIterator-form", inline && "RaSimpleFormIterator-inline"]
              .filter(Boolean)
              .join(" ")}
          >
            {children}
          </Inputs>
          {!disabled && (
            <HStack gap={0} className="RaSimpleFormIterator-action">
              {!disableReordering && reOrderButtons}
              {!removeDisabled(record) && removeButton}
            </HStack>
          )}
        </HStack>
      </Card>
    </SimpleFormIteratorItemBase>
  );
});
