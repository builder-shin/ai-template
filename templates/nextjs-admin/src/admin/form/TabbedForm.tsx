import { Form, type FormProps } from "ra-core";
import { Children, isValidElement, type ReactNode } from "react";
import { FormTab } from "./FormTab";
import { TabbedFormView, type TabbedFormViewProps } from "./TabbedFormView";
import { useFormRootPath } from "./useFormRootPath";

export interface TabbedFormProps<RecordType = unknown>
  extends Omit<FormProps<RecordType>, "render">, Omit<TabbedFormViewProps, "children"> {
  children: ReactNode;
  className?: string;
  /** 기본 `<Toolbar/>`. false면 없다. */
  toolbar?: ReactNode | false;
}

/** 입력을 탭으로 나눈 폼. 자식은 `<TabbedForm.Tab>`이다. 기본으로 고른 탭을 URL(`…/<순서>`)과 맞춘다. */
export function TabbedForm<RecordType = unknown>({
  children,
  className,
  resource,
  syncWithLocation,
  tabs,
  toolbar,
  ...rest
}: TabbedFormProps<RecordType>) {
  const formRootPathname = useFormRootPath();
  return (
    <Form<RecordType>
      formRootPathname={formRootPathname}
      {...(resource ? { resource } : {})}
      {...rest}
    >
      <TabbedFormView
        formRootPathname={formRootPathname}
        {...(className ? { className } : {})}
        {...(resource ? { resource } : {})}
        {...(syncWithLocation !== undefined ? { syncWithLocation } : {})}
        {...(tabs ? { tabs } : {})}
        {...(toolbar !== undefined ? { toolbar } : {})}
      >
        {children}
      </TabbedFormView>
    </Form>
  );
}

TabbedForm.Tab = FormTab;

const getPath = (value: unknown, path: string) =>
  path
    .split(".")
    .reduce<unknown>((current, key) => (current as Record<string, unknown> | null)?.[key], value);

/** 오류가 있는 입력을 품은 탭의 label 목록. react-admin처럼 폐기 예정 경고를 낸다. */
export const findTabsWithErrors = (children: ReactNode, errors: unknown) => {
  console.warn(
    "Deprecated. FormTab now wrap their content inside a FormGroupContextProvider. If you implemented custom forms with tabs, please use the FormGroupContextProvider. See https://marmelab.com/react-admin/EditTutorial.html#grouping-inputs",
  );
  return Children.toArray(children).reduce<ReactNode[]>((acc, child) => {
    if (!isValidElement<{ children?: ReactNode; label?: ReactNode }>(child)) return acc;
    const inputs = Children.toArray(child.props.children);
    const hasError = inputs.some(
      (input) =>
        isValidElement<{ source?: string }>(input) &&
        input.props.source &&
        getPath(errors, input.props.source),
    );
    return hasError ? [...acc, child.props.label] : acc;
  }, []);
};
