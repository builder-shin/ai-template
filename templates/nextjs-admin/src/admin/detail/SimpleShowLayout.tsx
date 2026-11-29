import { VStack } from "@astryxdesign/core/Stack";
import { OptionalRecordContextProvider, useRecordContext, type RaRecord } from "ra-core";
import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";
import { Labeled } from "./Labeled";

export interface SimpleShowLayoutProps {
  children: ReactNode;
  className?: string;
  record?: RaRecord;
  spacing?: ComponentProps<typeof VStack>["gap"];
}

/** 필드를 한 줄씩 쌓고 각 필드를 Labeled로 감싼다. 자식의 label={false}는 Labeled가 처리한다. */
export function SimpleShowLayout({
  children,
  className,
  record: recordProp,
  spacing = 1,
}: SimpleShowLayoutProps) {
  const record = useRecordContext(recordProp ? { record: recordProp } : undefined);
  if (!record) return null;
  return (
    <OptionalRecordContextProvider {...(recordProp ? { value: recordProp } : {})}>
      <VStack className={className ?? ""} gap={spacing}>
        {Children.map(children, (field) =>
          field && isValidElement<{ source?: string; className?: string }>(field) ? (
            <Labeled
              key={field.props.source}
              className={[
                "ra-field",
                field.props.source && `ra-field-${field.props.source}`,
                field.props.className,
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {field}
            </Labeled>
          ) : null,
        )}
      </VStack>
    </OptionalRecordContextProvider>
  );
}
