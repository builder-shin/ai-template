import { VStack } from "@astryxdesign/core/Stack";
import { FormGroupContextProvider } from "ra-core";
import { useContext, type ReactElement, type ReactNode } from "react";
import { TabPanel } from "../core/TabPanel";
import { FormTabHeader } from "./FormTabHeader";
import { TabbedFormIdPrefixContext, TabbedFormSyncContext } from "./tabbedFormSync";

export interface FormTabProps {
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  count?: ReactNode;
  hidden?: boolean;
  icon?: ReactElement;
  intent?: "header" | "content";
  label: string;
  /** 위치와 맞출 때 탭의 경로. 없으면 순서(첫 탭은 빈 경로)다. */
  path?: string;
  resource?: string;
  syncWithLocation?: boolean;
  value?: string | number;
}

/**
 * TabbedForm.Tab. TabbedForm이 두 번 그린다. intent="header"면 탭 머리, 아니면 입력 묶음이다.
 * 묶음은 고르지 않아도 그려 두고 숨긴다(G17). 입력이 폼 그룹에 남아 값과 오류 점이 이어진다.
 */
export function FormTab({
  children,
  className,
  contentClassName,
  count,
  hidden,
  icon,
  intent,
  label,
  syncWithLocation,
  value,
}: FormTabProps) {
  const syncedWithLocation = useContext(TabbedFormSyncContext);
  const idPrefix = useContext(TabbedFormIdPrefixContext);
  if (value === undefined) throw new Error("the value prop is required at runtime");
  if (intent === "header") {
    return (
      <FormTabHeader
        label={label}
        value={value}
        {...(count !== undefined ? { count } : {})}
        {...(icon ? { icon } : {})}
        {...(className ? { className } : {})}
        {...(syncWithLocation !== undefined ? { syncWithLocation } : {})}
      />
    );
  }
  return (
    <FormGroupContextProvider name={value.toString()}>
      <TabPanel
        id={`${idPrefix}-tabpanel-${value}`}
        labelledBy={`${idPrefix}-tabheader-${value}`}
        // 위치와 맞추면 머리가 tablist가 아니라 링크 탐색이라 tabpanel이 아니다(react-admin 패널은 role이 없다).
        role={syncedWithLocation ? "region" : "tabpanel"}
        selected={!hidden}
        className={contentClassName}
      >
        <VStack gap={2} hAlign="start">
          {children}
        </VStack>
      </TabPanel>
    </FormGroupContextProvider>
  );
}
FormTab.displayName = "FormTab";
