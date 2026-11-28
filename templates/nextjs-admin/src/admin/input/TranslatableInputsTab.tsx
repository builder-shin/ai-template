import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Tab } from "@astryxdesign/core/TabList";
import { useFormGroup, useTranslate } from "ra-core";
import { capitalize } from "../core/capitalize";

export interface TranslatableInputsTabProps {
  groupKey?: string;
  locale: string;
  value?: string;
}

/** 로케일 하나를 고르는 탭. 그 로케일의 입력에 오류가 있으면 오류 점을 단다. */
export function TranslatableInputsTab({
  groupKey = "",
  locale,
  value,
}: TranslatableInputsTabProps) {
  const { isValid } = useFormGroup(`${groupKey}${locale}`);
  const translate = useTranslate();
  return (
    <Tab
      id={`translatable-header-${groupKey}${locale}`}
      panelId={`translatable-content-${groupKey}${locale}`}
      value={value ?? locale}
      label={translate(`ra.locales.${locale}`, {
        _: capitalize(locale),
      })}
      {...(isValid
        ? {}
        : {
            endContent: <StatusDot variant="error" label={translate("ra.message.invalid_form")} />,
          })}
    />
  );
}
