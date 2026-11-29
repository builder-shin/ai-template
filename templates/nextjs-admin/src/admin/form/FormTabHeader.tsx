import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Tab } from "@astryxdesign/core/TabList";
import { useFormGroup, useTranslate } from "ra-core";
import { useContext, type ReactElement, type ReactNode } from "react";
import { tabLabel, useTabHref } from "../core/useTabHref";
import { TabbedFormIdPrefixContext } from "./tabbedFormSync";

export interface FormTabHeaderProps {
  className?: string;
  count?: ReactNode;
  icon?: ReactElement;
  label: string;
  syncWithLocation?: boolean;
  value: string | number;
}

/** TabbedForm 탭 하나의 머리. 위치와 맞추면 링크이고, 탭의 입력에 오류가 있으면 오류 점을 단다. */
export function FormTabHeader({
  className,
  count,
  icon,
  label,
  syncWithLocation,
  value,
}: FormTabHeaderProps) {
  const translate = useTranslate();
  const { isValid } = useFormGroup(value.toString());
  const href = useTabHref(value);
  const idPrefix = useContext(TabbedFormIdPrefixContext);
  const isPrimitive = typeof count === "string" || typeof count === "number";
  const errorDot = isValid ? null : (
    <StatusDot variant="error" label={translate("ra.message.invalid_form")} />
  );
  return (
    <Tab
      id={`${idPrefix}-tabheader-${value}`}
      value={String(value)}
      label={tabLabel(translate(label, { _: label }), count)}
      className={["form-tab", className, !isValid && "error"].filter(Boolean).join(" ")}
      {...(syncWithLocation ? { href } : { panelId: `${idPrefix}-tabpanel-${value}` })}
      {...(icon ? { icon } : {})}
      {...(errorDot || (count != null && !isPrimitive)
        ? {
            endContent: (
              <>
                {!isPrimitive && count}
                {errorDot}
              </>
            ),
          }
        : {})}
    />
  );
}
