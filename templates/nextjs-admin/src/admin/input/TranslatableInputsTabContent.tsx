import { VStack } from "@astryxdesign/core/Stack";
import {
  FormGroupContextProvider,
  RecordContextProvider,
  SourceContextProvider,
  useRecordContext,
  useSourceContext,
  useTranslatableContext,
  type RaRecord,
} from "ra-core";
import { useMemo, type ReactNode } from "react";

export interface TranslatableInputsTabContentProps {
  children: ReactNode;
  className?: string;
  groupKey?: string;
  locale: string;
  record?: RaRecord;
  resource?: string;
}

/** 로케일 하나의 입력 묶음. 자식의 source에 `.<locale>`을 붙인다. */
export function TranslatableInputsTabContent(props: TranslatableInputsTabContentProps) {
  const { children, className, groupKey = "", locale } = props;
  const { selectedLocale, getRecordForLocale } = useTranslatableContext();
  const parentSourceContext = useSourceContext();
  const record = useRecordContext(props);
  const sourceContext = useMemo(
    () => ({
      getSource: (source: string) => {
        if (!source) throw new Error("Children of TranslatableInputs must have a source");
        return parentSourceContext.getSource(`${source}.${locale}`);
      },
      getLabel: (source: string) => parentSourceContext.getLabel(source),
    }),
    [locale, parentSourceContext],
  );
  const recordForLocale = useMemo(
    () => getRecordForLocale(record, locale),
    [getRecordForLocale, record, locale],
  );
  // 고르지 않은 로케일도 그려 둔다. 입력이 폼 그룹에 남아야 검증과 탭의 오류 점이 이어진다.
  // Astryx 스택의 display가 hidden 속성을 덮으므로 display를 정하지 않는 section이 숨김을 맡는다.
  return (
    <FormGroupContextProvider name={`${groupKey}${locale}`}>
      <section
        role="tabpanel"
        id={`translatable-content-${groupKey}${locale}`}
        aria-labelledby={`translatable-header-${groupKey}${locale}`}
        hidden={selectedLocale !== locale}
        className={className}
      >
        <VStack gap={2}>
          <SourceContextProvider value={sourceContext}>
            <RecordContextProvider value={recordForLocale}>{children}</RecordContextProvider>
          </SourceContextProvider>
        </VStack>
      </section>
    </FormGroupContextProvider>
  );
}
