import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import { PreferenceKeyContextProvider, useResourceContext, useTranslate } from "ra-core";
import { Button, type ButtonProps } from "../../button/Button";
import { FieldsSelector } from "../../preferences/FieldsSelector";

export interface SelectColumnsButtonProps extends ButtonProps {
  preferenceKey?: string;
  resource?: string;
}

/** 같은 preferenceKey의 DatagridConfigurable 열을 켜고 끄고 옮긴다. Popover 안의 FieldsSelector다. */
export function SelectColumnsButton({
  label = "ra.action.select_columns",
  preferenceKey,
  resource: resourceProp,
  ...rest
}: SelectColumnsButtonProps) {
  const resource = useResourceContext(resourceProp ? { resource: resourceProp } : {});
  const translate = useTranslate();
  return (
    <Popover
      label={translate(label, { _: "Columns" })}
      closeButtonLabel={translate("ra.action.close")}
      padding={1}
      content={
        <PreferenceKeyContextProvider
          value={`preferences.${preferenceKey || `${resource}.datagrid`}`}
        >
          <FieldsSelector name="columns" availableName="availableColumns" />
        </PreferenceKeyContextProvider>
      }
    >
      <Button label={label} {...rest}>
        <Icon icon="ra:columns" />
      </Button>
    </Popover>
  );
}
