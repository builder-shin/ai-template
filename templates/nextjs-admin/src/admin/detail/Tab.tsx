import { VStack } from "@astryxdesign/core/Stack";
import { Tab as AstryxTab } from "@astryxdesign/core/TabList";
import { useTranslate, type RaRecord } from "ra-core";
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { tabLabel, useTabHref } from "../core/useTabHref";
import { Labeled } from "./Labeled";

/** TabbedShowLayout마다 다른 탭 머리·패널 id 앞부분. 한 화면의 두 레이아웃이 id를 나누지 않게 한다. */
export const TabIdPrefixContext = createContext("show");

export interface TabProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  context?: "header" | "content";
  count?: ReactNode;
  icon?: ReactElement;
  label: string;
  /** 위치와 맞출 때 탭의 경로. 없으면 순서(첫 탭은 빈 경로)다. */
  path?: string;
  record?: RaRecord;
  spacing?: ComponentProps<typeof VStack>["gap"];
  syncWithLocation?: boolean;
  value?: string | number;
}

/**
 * TabbedShowLayout.Tab. context="header"면 탭 머리, 아니면 필드 묶음이다.
 * 묶음은 SimpleShowLayout처럼 필드마다 Labeled로 감싼다.
 */
export function Tab({
  children,
  className,
  contentClassName,
  context,
  count,
  icon,
  label,
  spacing = 1,
  syncWithLocation = true,
  value,
}: TabProps) {
  const translate = useTranslate();
  const href = useTabHref(value);
  const idPrefix = useContext(TabIdPrefixContext);
  if (context === "header") {
    const isPrimitive = typeof count === "string" || typeof count === "number";
    return (
      <AstryxTab
        value={String(value ?? "")}
        label={tabLabel(translate(label, { _: label }), count)}
        className={["show-tab", className].filter(Boolean).join(" ")}
        // 위치와 맞추지 않으면 머리가 role="tablist"라 Astryx Tab이 여는 패널을 알아야 한다.
        {...(syncWithLocation
          ? { href }
          : { id: `${idPrefix}-tabheader-${value}`, panelId: `${idPrefix}-tabpanel-${value}` })}
        {...(icon ? { icon } : {})}
        {...(count != null && !isPrimitive ? { endContent: count } : {})}
      />
    );
  }
  return (
    <VStack className={contentClassName ?? ""} gap={spacing}>
      {Children.map(children, (field) =>
        field && isValidElement<{ source?: string; className?: string }>(field) ? (
          <Labeled
            key={field.props.source}
            className={[
              "ra-field",
              field.props.source && `ra-field-${field.props.source}`,
              "RaTab-row",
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
  );
}
