import { Children, isValidElement, useEffect, type ReactElement } from "react";
import {
  usePreference,
  useResourceContext,
  useSetInspectorTitle,
  useStore,
  useTranslate,
} from "ra-core";
import { Configurable, useRegionCustomizeLabel } from "../preferences/Configurable";
import { FieldsSelector, type SelectableField } from "../preferences/FieldsSelector";
import { SimpleForm, type SimpleFormProps } from "./SimpleForm";

export interface SimpleFormConfigurableProps extends SimpleFormProps {
  /** preference 키. 기본은 `<resource>.simpleForm`이다. */
  preferenceKey?: string;
  /** 처음에 숨길 입력의 source */
  omit?: string[];
  resource?: string;
}

export type SimpleFormConfigurableColumn = SelectableField;

const EMPTY_ARRAY: never[] = [];

function SimpleFormEditor() {
  useSetInspectorTitle("ra.configurable.SimpleForm.title", { _: "Form" });
  return <FieldsSelector name="inputs" availableName="availableInputs" />;
}

/** 편집 모드에서 입력을 숨기고 순서를 바꿀 수 있는 SimpleForm. */
export function SimpleFormConfigurable({
  preferenceKey,
  omit,
  ...props
}: SimpleFormConfigurableProps) {
  const translate = useTranslate();
  const resource = useResourceContext(props);
  const finalPreferenceKey = preferenceKey || `${resource}.simpleForm`;
  const openButtonLabel = useRegionCustomizeLabel(
    "ra.configurable.SimpleForm.title",
    "Form",
    resource,
  );
  const [availableInputs, setAvailableInputs] = useStore<SimpleFormConfigurableColumn[]>(
    `preferences.${finalPreferenceKey}.availableInputs`,
    EMPTY_ARRAY,
  );
  const [, setOmit] = useStore<string[] | undefined>(
    `preferences.${finalPreferenceKey}.omit`,
    omit,
  );

  useEffect(() => {
    // 첫 렌더나 preference를 지운 뒤에 입력 목록을 다시 적는다.
    const inputs =
      Children.map(props.children, (child, index) => {
        if (!isValidElement<{ source?: string; label?: string }>(child)) return null;
        const { source, label } = child.props;
        return {
          index: String(index),
          source: source as string,
          label:
            source || label
              ? label
              : translate("ra.configurable.SimpleForm.unlabeled", {
                  input: index,
                  _: "Unlabeled input #%{input}",
                }),
        } as SimpleFormConfigurableColumn;
      })?.filter((column) => column != null) ?? EMPTY_ARRAY;
    if (inputs.length !== availableInputs.length) {
      setAvailableInputs(inputs);
      setOmit(omit || EMPTY_ARRAY);
    }
  }, [availableInputs]); // eslint-disable-line react-hooks/exhaustive-deps -- 사유: react-admin처럼 목록이 바뀔 때만 다시 적는다.

  return (
    <Configurable
      editor={<SimpleFormEditor />}
      preferenceKey={finalPreferenceKey}
      openButtonLabel={openButtonLabel}
    >
      <SimpleFormWithPreferences {...props} />
    </Configurable>
  );
}

function SimpleFormWithPreferences({ children, ...props }: SimpleFormProps): ReactElement {
  const [availableInputs] = usePreference<SimpleFormConfigurableColumn[]>("availableInputs", []);
  const [omit] = usePreference<string[]>("omit", []);
  const [inputs] = usePreference<string[] | undefined>(
    "inputs",
    availableInputs.filter((input) => !omit?.includes(input.source)).map((input) => input.index),
  );
  const childrenArray = Children.toArray(children);
  return (
    <SimpleForm {...props}>
      {inputs === undefined ? children : inputs.map((index) => childrenArray[Number(index)])}
    </SimpleForm>
  );
}
