import { Tokenizer } from "@astryxdesign/core/Tokenizer";
import { Typeahead } from "@astryxdesign/core/Typeahead";
import type { SearchableItem } from "@astryxdesign/core/Typeahead";
import {
  removeEmpty,
  useChoices,
  useChoicesContext,
  useGetRecordRepresentation,
  useInput,
  useSupportCreateSuggestion,
  useTranslate,
  type ChoicesProps,
  type RaRecord,
  type SupportCreateSuggestionOptions,
} from "ra-core";
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { Offline } from "../layout/Offline";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type AutocompleteInputProps = Omit<CommonInputProps, "source" | "onChange"> &
  Omit<ChoicesProps, "disableValue"> &
  Omit<SupportCreateSuggestionOptions, "handleChange" | "optionText" | "filter"> & {
    /** react-admin과 같이 ReferenceInput 안에서는 source를 문맥에서 받는다. */
    source?: string;
    /** 입력한 글자로 setFilters를 부르기 전 기다리는 시간(ms). */
    debounce?: number;
    emptyText?: string;
    emptyValue?: unknown;
    filterToQuery?: (searchText: string) => Record<string, unknown>;
    inputText?: (option: RaRecord) => string;
    /** react-admin과 같다(레거시). 고른 값이 글자와 맞으면 그 선택지만 제안한다. */
    limitChoicesToValue?: boolean;
    matchSuggestion?: (filter: string, suggestion: RaRecord, exact?: boolean) => boolean;
    multiple?: boolean;
    noOptionsText?: string;
    /** 연결이 없어 선택지를 받지 못했을 때 입력 대신 그린다. false면 그리지 않는다. */
    offline?: ReactNode;
    onChange?: (value: unknown, record: unknown) => void;
    placeholder?: string;
    /** 있으면 ChoicesContext setFilters 대신 입력한 글자로 부른다(debounce 뒤). */
    setFilter?: (value: string) => void;
    shouldRenderSuggestions?: (filter: string) => boolean;
    suggestionLimit?: number;
  };

type Item = SearchableItem<RaRecord>;

const defaultOffline = <Offline variant="inline" />;

const defaultFilterToQuery = (searchText: string) => ({ q: searchText });

/**
 * react-admin AutocompleteInput. 한 값은 Astryx `Typeahead`, `multiple`이면 `Tokenizer`다.
 * 참조 안에서는 입력한 글자를 `filterToQuery`로 바꿔 ChoicesContext `setFilters`를 부르고 돌아온 선택지를 보인다.
 */
export function AutocompleteInput(props: AutocompleteInputProps) {
  const {
    choices: choicesProp,
    create,
    createLabel,
    createItemLabel = "ra.action.create_item",
    createValue,
    createHintValue,
    debounce = 250,
    emptyText,
    emptyValue = "",
    filterToQuery = defaultFilterToQuery,
    inputText,
    limitChoicesToValue,
    isFetching: isFetchingProp,
    isLoading: isLoadingProp,
    isPending: isPendingProp,
    matchSuggestion,
    multiple = false,
    noOptionsText,
    offline = defaultOffline,
    onCreate,
    optionText,
    optionValue,
    placeholder,
    resource: resourceProp,
    setFilter,
    shouldRenderSuggestions,
    source: sourceProp,
    suggestionLimit = Infinity,
    translateChoice,
    disabled,
    readOnly,
  } = props;
  const translate = useTranslate();
  const context = useChoicesContext({
    ...(choicesProp ? { choices: choicesProp } : {}),
    ...(isFetchingProp !== undefined ? { isFetching: isFetchingProp } : {}),
    ...(isLoadingProp !== undefined ? { isLoading: isLoadingProp } : {}),
    ...(isPendingProp !== undefined ? { isPending: isPendingProp } : {}),
    ...(resourceProp ? { resource: resourceProp } : {}),
    ...(sourceProp ? { source: sourceProp } : {}),
  });
  const {
    allChoices,
    error: fetchError,
    isFromReference,
    isPaused,
    isPending,
    resource,
    setFilters,
  } = context;
  const source = context.source as string;
  // 선택지 props도 함께 넘긴다. useInput은 모르는 값을 무시한다(react-admin과 같다).
  const input = useInput({ ...props, resource, source });
  const { field, isRequired } = input;
  const parts = useInputParts({ ...props, source }, input);
  useEffect(() => {
    if (emptyValue == null)
      throw new Error(
        "emptyValue being set to null or undefined is not supported. Use parse to turn the empty string into null.",
      );
  }, [emptyValue]);

  const textKey = typeof optionText === "string" ? optionText : "name";
  const finalChoices = useMemo(
    () =>
      emptyText == undefined || isRequired || multiple
        ? (allChoices ?? [])
        : [
            {
              [optionValue ?? "id"]: emptyValue,
              [textKey]: translate(emptyText, { _: emptyText }),
            },
            ...(allChoices ?? []),
          ],
    [allChoices, emptyText, emptyValue, isRequired, multiple, optionValue, textKey, translate],
  );
  const getRecordRepresentation = useGetRecordRepresentation(resource);
  const resolvedText = optionText ?? (isFromReference ? getRecordRepresentation : undefined);
  const { getChoiceText, getChoiceValue } = useChoices({
    ...(resolvedText ? { optionText: resolvedText } : {}),
    ...(optionValue ? { optionValue } : {}),
    translateChoice: translateChoice ?? !isFromReference,
  });

  // onCreate·create로 만든 레코드는 선택지에 아직 없을 수 있어 따로 기억한다.
  const [created, setCreated] = useState<RaRecord[]>([]);
  const [query, setQuery] = useState("");
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const known = [...finalChoices, ...created];
  const findChoice = (value: unknown) =>
    known.find((choice) => String(getChoiceValue(choice)) === String(value));

  const handleChange = (next: unknown) => {
    // 선택지에 이미 있는 레코드(보통 고르기)는 기억하지 않는다.
    if (
      next &&
      typeof next === "object" &&
      !Array.isArray(next) &&
      !findChoice(getChoiceValue(next))
    )
      setCreated((list) => [...list, next as RaRecord]);
    if (multiple) {
      if (Array.isArray(next)) field.onChange(next.map(getChoiceValue), next);
      else field.onChange([...(field.value ?? []), getChoiceValue(next)], next);
    } else field.onChange(getChoiceValue(next) ?? emptyValue, next);
  };
  const support = useSupportCreateSuggestion({
    handleChange,
    filter: query,
    createItemLabel,
    ...(create ? { create } : {}),
    ...(createLabel !== undefined ? { createLabel } : {}),
    ...(createValue ? { createValue } : {}),
    ...(createHintValue ? { createHintValue } : {}),
    ...(onCreate ? { onCreate } : {}),
    ...(optionText ? { optionText } : {}),
  });

  const label = (choice: RaRecord) => {
    if (choice.id === support.createId) return choice[textKey] as ReactNode;
    if (inputText) return inputText(choice);
    return getChoiceText(choice) as ReactNode;
  };
  const toItem = (choice: RaRecord): Item => {
    const text = label(choice);
    const isText = typeof text === "string";
    return {
      id: choice.id === support.createId ? String(choice.id) : String(getChoiceValue(choice)),
      label: isText ? text : String(getChoiceValue(choice) ?? ""),
      ...(isText ? {} : { element: text }),
      auxiliaryData: choice,
    };
  };
  const labelOf = (choice: RaRecord) => {
    const text = label(choice);
    return typeof text === "string" ? text : "";
  };

  const current: unknown[] = multiple
    ? Array.isArray(field.value)
      ? field.value
      : field.value != null
        ? [field.value]
        : []
    : [field.value];
  const selected = current.flatMap((value) => {
    const choice = findChoice(value);
    return choice ? [choice] : [];
  });

  /** react-admin filterOptions와 같다. 참조면 거르지 않고, 아니면 글자로 거른 뒤 생성 항목을 붙인다. */
  const itemsFor = (text: string, choices: RaRecord[]) => {
    if (shouldRenderSuggestions && !shouldRenderSuggestions(text)) return [];
    const match =
      matchSuggestion ??
      ((filter: string, choice: RaRecord) =>
        labelOf(choice).toLowerCase().includes(filter.toLowerCase()));
    let list = isFromReference ? choices : choices.filter((choice) => match(text, choice));
    // react-admin getSuggestions와 같다: 고른 값이 글자와 맞으면 그 선택지만 남긴다.
    const only = selected[0];
    if (limitChoicesToValue && !isFromReference && !multiple && only && match(text, only))
      list = [only];
    list = list.slice(0, suggestionLimit);
    if (create || onCreate) {
      const matches =
        selected.some((choice) => labelOf(choice) === text) ||
        choices.some((choice) => labelOf(choice) === text);
      if (text === "" && createLabel) list = [...list, support.getCreateItem("")];
      else if (text && !matches) list = [...list, support.getCreateItem(text)];
    }
    return list.map(toItem);
  };

  // search가 돌려줄 약속. 요청한 필터의 목록 읽기가 끝나면 그때의 선택지로 푼다.
  const latest = useRef({ choices: finalChoices, isFetching: false, filterValues: {} as object });
  const pending = useRef<{
    text: string;
    key: string | null;
    resolve: (items: Item[]) => void;
  }>(null);
  const settle = () => {
    const wait = pending.current;
    const state = latest.current;
    if (!wait || state.isFetching) return;
    // key가 null이면(setFilter) 그 뒤 첫 렌더의 선택지로 푼다.
    if (wait.key !== null && JSON.stringify(state.filterValues) !== wait.key) return;
    pending.current = null;
    wait.resolve(itemsFor(wait.text, state.choices));
  };
  useEffect(() => {
    latest.current = {
      choices: finalChoices,
      isFetching: Boolean(context.isFetching),
      filterValues: context.filterValues ?? {},
    };
    settle();
  });
  const run = (text: string): Item[] | Promise<Item[]> => {
    setQuery(text);
    if (setFilter)
      // shortcut: 부모가 setFilter 뒤 선택지를 비동기로 바꾸면 다음 검색에서야 보인다. 필요하면 update(SearchContext)로 넓힌다.
      return new Promise((resolve) => {
        pending.current = { text, key: null, resolve };
        setFilter(text);
        rerender();
      });
    if (!isFromReference || choicesProp) return itemsFor(text, finalChoices);
    const filter = filterToQuery(text);
    return new Promise((resolve) => {
      pending.current = { text, key: JSON.stringify(removeEmpty(filter)), resolve };
      setFilters(filter, undefined, false);
      settle();
    });
  };
  // Astryx는 searchSource가 바뀌면 검색을 다시 시작하므로 같은 객체를 두고 최신 run을 부른다.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });
  const [searchSource] = useState(() => ({
    search: (text: string) => runRef.current(text),
    bootstrap: () => runRef.current(""),
  }));

  // react-admin과 같이 검증 오류(error?.message)가 목록 읽기 오류보다 먼저다.
  const status =
    parts.status?.type === "error" || !fetchError
      ? parts.status
      : {
          type: "error" as const,
          message: translate(fetchError.message, { _: fetchError.message }),
        };
  const common = {
    ...parts,
    ...(status ? { status } : {}),
    searchSource,
    debounceMs: setFilter || (isFromReference && !choicesProp) ? debounce : 0,
    hasEntriesOnFocus: true,
    // react-admin은 제안을 자른 뒤 생성 항목을 붙이므로 그 한 칸을 더 둔다.
    maxMenuItems: create || onCreate ? suggestionLimit + 1 : suggestionLimit,
    isDisabled: Boolean(disabled || readOnly),
    ...(placeholder ? { placeholder } : {}),
    ...(noOptionsText ? { emptySearchText: translate(noOptionsText, { _: noOptionsText }) } : {}),
  };
  const pick = (item: Item | undefined) => {
    if (!item?.auxiliaryData || item.id === support.createHintId) return;
    void support.handleChange(item.auxiliaryData);
  };

  // react-admin과 같다: 받은 선택지 없이 요청이 멈췄으면(연결 없음) offline을 그린다.
  if (isPending && isPaused && offline !== false && offline !== undefined) return offline;

  return (
    <>
      {multiple ? (
        <Tokenizer
          {...common}
          value={selected.map(toItem)}
          onChange={(items) => {
            const last = items.at(-1);
            if (last && last.id === support.createHintId) return;
            void support.handleChange(items.map((item) => item.auxiliaryData));
          }}
          onBlur={() => field.onBlur()}
          htmlName={field.name}
        />
      ) : (
        <Typeahead
          {...common}
          value={selected[0] ? toItem(selected[0]) : null}
          onChange={(item) => (item ? pick(item) : field.onChange(emptyValue, ""))}
          onOpenChange={(isOpen) => isOpen || field.onBlur()}
        />
      )}
      {support.createElement}
    </>
  );
}
