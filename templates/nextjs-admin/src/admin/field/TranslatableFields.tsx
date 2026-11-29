import { VStack } from "@astryxdesign/core/Stack";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import {
  getResourceFieldLabelKey,
  RecordContextProvider,
  SourceContextProvider,
  TranslatableContextProvider,
  useOptionalSourceContext,
  useRecordContext,
  useResourceContext,
  useTranslatable,
  useTranslatableContext,
  useTranslate,
  type RaRecord,
  type UseTranslatableOptions,
} from "ra-core";
import { Children, isValidElement, useMemo, type ReactElement, type ReactNode } from "react";
import { Labeled } from "../detail/Labeled";
import { capitalize } from "../core/capitalize";

export interface TranslatableFieldsProps extends UseTranslatableOptions {
  children: ReactNode;
  className?: string;
  record?: RaRecord;
  resource?: string;
  selector?: ReactElement;
  groupKey?: string;
}

/** 로케일마다 탭을 두고 고른 로케일의 값(`<source>.<locale>`)으로 자식 필드를 그린다. */
export function TranslatableFields(props: TranslatableFieldsProps) {
  const {
    defaultLocale,
    locales,
    groupKey = "",
    selector = <TranslatableFieldsTabs groupKey={groupKey} />,
    children,
    className,
    resource: resourceProp,
  } = props;
  const record = useRecordContext(props);
  if (!record) {
    throw new Error(
      "<TranslatableFields> was called outside of a RecordContext and without a record prop. You must set the record prop.",
    );
  }
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<TranslatableFields> was called outside of a ResourceContext and without a record prop. You must set the resource prop.",
    );
  }
  const context = useTranslatable({ ...(defaultLocale ? { defaultLocale } : {}), locales });
  return (
    <VStack gap={1} className={className ?? ""}>
      <TranslatableContextProvider value={context}>
        {selector}
        {locales.map((locale) => (
          <TranslatableFieldsTabContent
            key={locale}
            locale={locale}
            record={record}
            groupKey={groupKey}
            {...(resourceProp ? { resource: resourceProp } : {})}
          >
            {children}
          </TranslatableFieldsTabContent>
        ))}
      </TranslatableContextProvider>
    </VStack>
  );
}

function TranslatableFieldsTabs({ groupKey = "" }: { groupKey?: string }) {
  const { locales, selectLocale, selectedLocale } = useTranslatableContext();
  return (
    <TabList role="tablist" value={selectedLocale} onChange={selectLocale} hasDivider>
      {locales.map((locale) => (
        <TranslatableFieldsTab key={locale} value={locale} locale={locale} groupKey={groupKey} />
      ))}
    </TabList>
  );
}

export interface TranslatableFieldsTabProps {
  locale: string;
  groupKey?: string;
  value?: string;
}

export function TranslatableFieldsTab({
  locale,
  groupKey = "",
  value,
}: TranslatableFieldsTabProps) {
  const translate = useTranslate();
  return (
    <Tab
      id={`translatable-header-${groupKey}${locale}`}
      panelId={`translatable-content-${groupKey}${locale}`}
      value={value ?? locale}
      label={translate(`ra.locales.${groupKey}${locale}`, {
        _: capitalize(locale),
      })}
    />
  );
}

export interface TranslatableFieldsTabContentProps {
  children: ReactNode;
  className?: string;
  formGroupKeyPrefix?: string;
  groupKey: string;
  locale: string;
  record: RaRecord;
  resource?: string;
}

export function TranslatableFieldsTabContent(props: TranslatableFieldsTabContentProps) {
  const { children, groupKey = "", locale, record, resource: resourceProp, className } = props;
  const { selectedLocale, getRecordForLocale } = useTranslatableContext();
  const addLabel = Children.count(children) > 1;
  const parentSourceContext = useOptionalSourceContext();
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<TranslatableFieldsTabContent> was called outside of a ResourceContext and without a record prop. You must set the resource prop.",
    );
  }
  const sourceContext = useMemo(
    () => ({
      getSource: (source: string) =>
        parentSourceContext
          ? parentSourceContext.getSource(`${source}.${locale}`)
          : `${source}.${locale}`,
      getLabel: (source: string) =>
        parentSourceContext
          ? parentSourceContext.getLabel(source)
          : getResourceFieldLabelKey(resource, source),
    }),
    [locale, parentSourceContext, resource],
  );
  const recordForLocale = useMemo(
    () => getRecordForLocale(record, locale),
    [getRecordForLocale, record, locale],
  );
  // 스택의 display가 hidden 속성을 덮으므로 고르지 않은 로케일은 그리지 않는다.
  if (selectedLocale !== locale) return null;
  return (
    <VStack
      gap={2}
      role="tabpanel"
      id={`translatable-content-${groupKey}${locale}`}
      aria-labelledby={`translatable-header-${groupKey}${locale}`}
      className={className ?? ""}
    >
      <RecordContextProvider value={recordForLocale}>
        <SourceContextProvider value={sourceContext}>
          {Children.map(children, (field) =>
            field && isValidElement<{ label?: ReactNode; source?: string }>(field) ? (
              addLabel ? (
                <Labeled
                  {...(resourceProp ? { resource: resourceProp } : {})}
                  label={field.props.label}
                  {...(field.props.source ? { source: field.props.source } : {})}
                >
                  {field}
                </Labeled>
              ) : (
                field
              )
            ) : null,
          )}
        </SourceContextProvider>
      </RecordContextProvider>
    </VStack>
  );
}
