import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { genericMemo, useFieldValue, useTranslate } from "ra-core";
import type { ComponentProps } from "react";
import type { FieldProps } from "./TextField";

type IconType = ComponentProps<typeof Icon>["icon"];

export interface BooleanFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  valueLabelTrue?: string;
  valueLabelFalse?: string;
  TrueIcon?: IconType | null;
  FalseIcon?: IconType | null;
  looseValue?: boolean;
}

function BooleanFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: BooleanFieldProps<RecordType>,
) {
  const {
    className,
    emptyText,
    valueLabelTrue,
    valueLabelFalse,
    TrueIcon = "ra:true",
    FalseIcon = "ra:false",
    looseValue = false,
  } = props;
  const translate = useTranslate();
  const value = useFieldValue(props);
  const isTruthyValue = value === true || (looseValue && !!value);
  const ariaLabel =
    (value ? valueLabelTrue : valueLabelFalse) ||
    (isTruthyValue ? "ra.boolean.true" : "ra.boolean.false");

  if (looseValue || value === false || value === true) {
    const icon = isTruthyValue ? TrueIcon : FalseIcon;
    return icon ? (
      <Icon
        icon={icon}
        size="sm"
        label={translate(ariaLabel, { _: ariaLabel })}
        className={className ?? ""}
      />
    ) : null;
  }
  return emptyText ? (
    <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
  ) : null;
}

export const BooleanField = genericMemo(BooleanFieldImpl);
