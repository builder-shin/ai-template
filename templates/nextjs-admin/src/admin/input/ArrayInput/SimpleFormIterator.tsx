import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  RecordContextProvider,
  SimpleFormIteratorBase,
  useArrayInput,
  useEvent,
  useGetArrayInputNewItemDefaults,
  useRecordContext,
  useSimpleFormIterator,
  useWrappedSource,
  type RaRecord,
  type SimpleFormIteratorBaseProps,
  type SimpleFormIteratorDisableRemoveFunction,
} from "ra-core";
import { get } from "react-hook-form";
import { useState, type ReactNode } from "react";
import { IconButtonWithTooltip } from "../../button/IconButtonWithTooltip";
import { Confirm } from "../../layout/Confirm";
import { AddItemButton } from "./AddItemButton";
import {
  SimpleFormIteratorItem,
  type SimpleFormIteratorGetItemLabelFunc,
} from "./SimpleFormIteratorItem";

export interface SimpleFormIteratorProps extends Omit<
  SimpleFormIteratorBaseProps,
  "children" | "inputs"
> {
  addButton?: ReactNode;
  children?: ReactNode;
  className?: string;
  readOnly?: boolean;
  disabled?: boolean;
  disableAdd?: boolean;
  disableClear?: boolean;
  disableRemove?: boolean | SimpleFormIteratorDisableRemoveFunction;
  disableReordering?: boolean;
  /** react-admin과 같이 루트에 `fullwidth` class를 단다. Astryx 스택은 이미 너비를 채운다. */
  fullWidth?: boolean;
  getItemLabel?: boolean | SimpleFormIteratorGetItemLabelFunc;
  inline?: boolean;
  record?: RaRecord;
  removeButton?: ReactNode;
  reOrderButtons?: ReactNode;
  resource?: string;
  source?: string;
}

/** ArrayInput의 항목을 Card 목록으로 그리고 더하기·지우기·순서 바꾸기·전체 지우기를 단다. */
export function SimpleFormIterator(props: SimpleFormIteratorProps) {
  const {
    addButton = <AddItemButton />,
    removeButton,
    reOrderButtons,
    children,
    className,
    disabled,
    disableAdd = false,
    disableClear,
    disableRemove = false,
    disableReordering,
    fullWidth,
    inline,
    getItemLabel = false,
  } = props;
  const finalSource = useWrappedSource("");
  if (!finalSource) {
    throw new Error(
      "SimpleFormIterator can only be called within an iterator input like ArrayInput",
    );
  }
  const { fields } = useArrayInput(props);
  const record = useRecordContext(props);
  const records: RaRecord[] | undefined = get(record, finalSource);
  const getNewItemDefaults = useGetArrayInputNewItemDefaults(fields);
  const getItemDefaults = useEvent((item: unknown = undefined) =>
    item != null ? item : getNewItemDefaults(children),
  );
  return (
    <SimpleFormIteratorBase getItemDefaults={getItemDefaults} {...props}>
      <VStack
        gap={1}
        className={[className, fullWidth && "fullwidth", disabled && "disabled"]
          .filter(Boolean)
          .join(" ")}
      >
        <VStack gap={1} role="list" className="RaSimpleFormIterator-list">
          {fields.map((member, index) => (
            <RecordContextProvider key={member.id} value={records?.[index] || {}}>
              <SimpleFormIteratorItem
                index={index}
                fields={fields}
                {...(props.resource ? { resource: props.resource } : {})}
                disabled={disabled}
                disableRemove={disableRemove}
                disableReordering={disableReordering}
                getItemLabel={getItemLabel}
                removeButton={removeButton}
                reOrderButtons={reOrderButtons}
                inline={inline}
              >
                {children}
              </SimpleFormIteratorItem>
            </RecordContextProvider>
          ))}
        </VStack>
        {!disabled && !(disableAdd && (disableClear || disableRemove)) && (
          <HStack gap={0} className="RaSimpleFormIterator-buttons">
            {!disableAdd && (
              <HStack gap={0} className="RaSimpleFormIterator-add">
                {addButton}
              </HStack>
            )}
            <HStack gap={0} className="RaSimpleFormIterator-clear">
              <SimpleFormIteratorClearButton
                disableClear={disableClear}
                disableRemove={disableRemove}
              />
            </HStack>
          </HStack>
        )}
      </VStack>
    </SimpleFormIteratorBase>
  );
}

interface ClearButtonProps {
  disableClear?: boolean | undefined;
  disableRemove?: boolean | SimpleFormIteratorDisableRemoveFunction | undefined;
}

/** 확인한 뒤 배열을 비운다. 항목이 없거나 지우기를 모두 껐으면 그리지 않는다. */
function SimpleFormIteratorClearButton({ disableClear, disableRemove }: ClearButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { clear, total } = useSimpleFormIterator();
  if (total === 0 || disableClear === true || disableRemove === true) return null;
  return (
    <>
      <Confirm
        isOpen={isOpen}
        title="ra.action.clear_array_input"
        content="ra.message.clear_array_input"
        onConfirm={() => {
          clear();
          // Astryx AlertDialog는 실행 버튼 뒤에 스스로 닫지 않는다.
          setIsOpen(false);
        }}
        onClose={() => setIsOpen(false)}
      />
      <IconButtonWithTooltip
        label="ra.action.clear_array_input"
        size="small"
        onClick={() => setIsOpen(true)}
      >
        <Icon icon="ra:clear" />
      </IconButtonWithTooltip>
    </>
  );
}
