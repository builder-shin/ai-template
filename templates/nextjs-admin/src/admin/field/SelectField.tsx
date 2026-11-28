import { Text } from "@astryxdesign/core/Text";
import { genericMemo, useChoices, useFieldValue, useTranslate, type ChoicesProps } from "ra-core";
import type { FieldProps } from "./TextField";

export interface SelectFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
>
  extends ChoicesProps, FieldProps<RecordType> {
  choices: NonNullable<ChoicesProps["choices"]>;
}

function SelectFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: SelectFieldProps<RecordType>,
) {
  const {
    className,
    emptyText,
    choices,
    optionValue = "id",
    optionText = "name",
    translateChoice = true,
  } = props;
  const value = useFieldValue(props);
  const { getChoiceText, getChoiceValue } = useChoices({
    optionText,
    optionValue,
    translateChoice,
  });
  const translate = useTranslate();
  const choice = choices.find((item) => getChoiceValue(item) === value);
  if (!choice) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  return <Text className={className ?? ""}>{getChoiceText(choice)}</Text>;
}

export const SelectField = genericMemo(SelectFieldImpl);
