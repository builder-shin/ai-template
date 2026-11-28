import { FilterLiveForm, useTranslate } from "ra-core";
import { memo } from "react";
import { TextInput, type TextInputProps } from "../../input/TextInput";

export type FilterLiveSearchProps = Omit<TextInputProps, "source" | "label"> & {
  /** 참이면 label을 자리표시자로 쓰고 라벨을 숨긴다. */
  hiddenLabel?: boolean;
  label?: string;
  source?: string;
};

/** 사이드바의 검색 칸. 입력하면 debounce 뒤 source(기본 q) 필터를 건다. */
export const FilterLiveSearch = memo(function FilterLiveSearch(props: FilterLiveSearchProps) {
  const translate = useTranslate();
  const {
    hiddenLabel,
    label = translate("ra.action.search"),
    placeholder,
    source = "q",
    ...rest
  } = props;
  const shownPlaceholder = placeholder ?? (hiddenLabel ? label : undefined);
  return (
    <FilterLiveForm>
      <TextInput
        resettable
        helperText={false}
        source={source}
        startIcon="search"
        label={hiddenLabel ? false : label}
        {...(shownPlaceholder ? { placeholder: shownPlaceholder } : {})}
        {...rest}
      />
    </FilterLiveForm>
  );
});
