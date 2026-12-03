import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { HStack } from "@astryxdesign/core/Stack";
import {
  useChoices,
  useGetRecordRepresentation,
  useListContext,
  useLocaleState,
  useReference,
  useResourceContext,
  useTranslate,
  useTranslateLabel,
  type Identifier,
  type OptionText,
} from "ra-core";
import { cloneElement, useRef, useState, type ReactElement } from "react";
import { DateTimeInput } from "../../input/DateTimeInput";

export interface FilterChipProps {
  className?: string;
  input: ReactElement;
}

type ChipInput = ReactElement<{
  source: string;
  label?: unknown;
  defaultValue?: unknown;
  choices?: Record<string, unknown>[];
  optionText?: OptionText;
  optionValue?: string;
  translateChoice?: boolean;
  reference?: string;
}>;

const isEmptyValue = (value: unknown): boolean => {
  if (value === "" || value == null) return true;
  if (typeof value === "object") return Object.values(value).every(isEmptyValue);
  return false;
};

const get = (values: Record<string, unknown>, path: string) =>
  path
    .split(".")
    .reduce<unknown>((value, key) => (value as Record<string, unknown>)?.[key], values);

const emptyRecord = {};

/** 칩 글자로 쓸 값 요약. 선택지·참조는 고른 항목의 글자, 날짜·시각은 지역 형식, 배열·객체는 개수다. */
function useSummary(input: ChipInput, value: unknown, hasValue: boolean) {
  const { choices, optionText, optionValue = "id", translateChoice, reference } = input.props;
  const translate = useTranslate();
  const [locale] = useLocaleState();
  const { getChoiceText } = useChoices({
    ...(optionText ? { optionText } : {}),
    optionValue,
    ...(translateChoice !== undefined ? { translateChoice } : {}),
  });
  const isList = Array.isArray(value);
  const { referenceRecord } = useReference({
    reference: reference ?? "",
    id: value as Identifier,
    options: { enabled: !!reference && hasValue && !isList },
  });
  const representation = useGetRecordRepresentation(reference)(referenceRecord);
  if (!hasValue) return undefined;
  const text = (node: unknown) =>
    typeof node === "string" || typeof node === "number" ? String(node) : String(value);
  if (isList) return String(value.length);
  if (reference) return referenceRecord ? text(representation) : String(value);
  if (choices) {
    const choice = choices.find((item) => String(item[optionValue]) === String(value));
    return choice ? text(getChoiceText(choice)) : String(value);
  }
  if (input.type === DateTimeInput) return new Date(String(value)).toLocaleString(locale);
  if (typeof value === "boolean") return translate(`ra.boolean.${value}`);
  if (typeof value === "object") return String(Object.keys(value as object).length);
  return String(value);
}

/** alwaysOn이 아닌 필터 하나. 점선 칩에 라벨과 값 요약을 보이고, 누르면 팝오버에 원래 입력을 그린다. */
export function FilterChip({ className, input }: FilterChipProps) {
  const filter = input as ChipInput;
  const { source, defaultValue } = filter.props;
  const resource = useResourceContext();
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const { filterValues, hideFilter, showFilter } = useListContext();
  const value = get(filterValues, source);
  const hasValue = !isEmptyValue(value);
  const summary = useSummary(filter, value, hasValue);
  const [isOpen, setIsOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement>(null);
  const label = String(
    translateLabel({
      ...(typeof filter.props.label === "string" ? { label: filter.props.label } : {}),
      ...(resource ? { resource } : {}),
      source,
    }),
  );
  return (
    <HStack className={className} gap={0.5} vAlign="center" data-source={source}>
      <Popover
        label={label}
        closeButtonLabel={translate("ra.action.close")}
        isOpen={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          // react-admin FilterButton이 필터를 보일 때처럼 비어 있으면 defaultValue를 넣는다.
          if (open && !hasValue && defaultValue !== undefined && defaultValue !== "") {
            showFilter(source, defaultValue);
          }
        }}
        // Astryx Popover는 닫혀도 내용을 둔다. 참조 입력이 첫 화면부터 목록을 부르지 않게 열 때만 그린다.
        content={
          isOpen &&
          cloneElement(filter as ReactElement<Record<string, unknown>>, {
            resource,
            record: emptyRecord,
            helperText: false,
            // FilterLiveForm은 처음 그린 입력에만 필터 값을 넣으므로 열 때 현재 값을 준다.
            defaultValue: value,
          })
        }
      >
        <Button
          ref={chipRef}
          className="RaFilterChip"
          icon={<Icon icon="ra:add" />}
          label={summary === undefined ? label : `${label}: ${summary}`}
          size="sm"
          variant="ghost"
        />
      </Popover>
      {hasValue && (
        <IconButton
          icon={<Icon icon="close" />}
          label={translate("app.filter.remove", {
            label,
            _: `${translate("ra.action.remove_filter")}: ${label}`,
          })}
          onClick={() => {
            hideFilter(source);
            // 지우기 버튼이 사라지므로 포커스를 칩 본체로 돌린다.
            chipRef.current?.focus();
          }}
          size="sm"
          variant="ghost"
        />
      )}
    </HStack>
  );
}
