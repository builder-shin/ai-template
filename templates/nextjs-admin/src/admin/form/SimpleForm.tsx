import { VStack } from "@astryxdesign/core/Stack";
import { Form, type FormProps } from "ra-core";
import type { ReactNode } from "react";
import { Toolbar } from "./Toolbar";

export interface SimpleFormProps<RecordType = unknown> extends Omit<
  FormProps<RecordType>,
  "render"
> {
  children: ReactNode;
  className?: string;
  /** 기본 `<Toolbar/>`. false면 없다. */
  toolbar?: ReactNode;
}

const defaultToolbar = <Toolbar />;

/** ra-core Form 안에 입력을 한 줄씩 쌓고 아래에 툴바를 둔다. */
export function SimpleForm<RecordType = unknown>({
  children,
  className,
  toolbar = defaultToolbar,
  ...rest
}: SimpleFormProps<RecordType>) {
  return (
    <Form<RecordType> {...rest}>
      <VStack
        className={className ?? ""}
        data-form-fields=""
        gap={4}
        hAlign="stretch"
        maxWidth={640}
      >
        {children}
      </VStack>
      {toolbar}
    </Form>
  );
}
