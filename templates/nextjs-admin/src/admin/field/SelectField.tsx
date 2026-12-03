import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import type { ComponentProps } from "react";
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

export type StatusColor = NonNullable<ComponentProps<typeof Token>["color"]>;

/** StatusField의 선택지. `color`가 없으면 Token 기본색이다. 선택지 목록에 `satisfies StatusChoice[]`를 단다. */
export interface StatusChoice {
  id: string | number;
  name: string;
  color?: StatusColor;
  [key: string]: unknown;
}

export interface StatusFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<SelectFieldProps<RecordType>, "choices" | "optionText"> {
  choices: StatusChoice[];
  /** Token 글자는 문자열이라 선택지의 키 이름만 받는다. 함수·요소 optionText는 SelectField를 쓴다. */
  optionText?: string;
}

/**
 * react-admin에 없는 이름이다. SelectField처럼 고른 선택지의 글자를 보이되 선택지의 `color`(Astryx Token 색)를
 * 입힌 Token으로 그린다. 상태 값처럼 짧은 분류에 쓴다(Astryx 규칙: Badge는 개수만).
 */
export function StatusField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: StatusFieldProps<RecordType>,
) {
  const translate = useTranslate();
  const { optionText = "name", translateChoice = true } = props;
  const statusText = (choice: StatusChoice) => {
    const text = String(choice[optionText] ?? "");
    return translateChoice ? translate(text, { _: text }) : text;
  };
  return (
    <SelectField
      {...props}
      optionText={(choice: StatusChoice) => (
        <Token label={statusText(choice)} color={choice.color ?? "default"} size="sm" />
      )}
    />
  );
}
