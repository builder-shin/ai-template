import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import { VStack } from "@astryxdesign/core/Stack";
import { useResourceContext, useTranslate } from "ra-core";
import { useCallback } from "react";
import { Button, type ButtonProps } from "../../button/Button";
import { setColumnsSelectorContainer } from "./ColumnsSelector";

export interface ColumnsButtonProps extends ButtonProps {
  resource?: string;
  storeKey?: string;
}

/** 같은 storeKey의 DataTable이 열 선택기를 이 Popover 안에 그린다. */
export function ColumnsButton({
  label = "ra.action.select_columns",
  resource: resourceProp,
  storeKey: storeKeyProp,
  ...rest
}: ColumnsButtonProps) {
  const resource = useResourceContext(resourceProp ? { resource: resourceProp } : {});
  const storeKey = storeKeyProp || `${resource}.datatable`;
  const translate = useTranslate();
  const container = useCallback(
    // React 19 ref 정리 함수로 이 버튼의 자리만 지운다.
    (element: HTMLElement | null) =>
      element ? setColumnsSelectorContainer(storeKey, element) : undefined,
    [storeKey],
  );
  return (
    <Popover
      label={translate(label, { _: "Columns" })}
      closeButtonLabel={translate("ra.action.close")}
      padding={1}
      content={<VStack ref={container} id={`${storeKey}-columnsSelector`} />}
    >
      <Button label={label} {...rest}>
        <Icon icon="ra:columns" />
      </Button>
    </Popover>
  );
}
