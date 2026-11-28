import { TabList } from "@astryxdesign/core/TabList";
import { useParams } from "ra-core";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export interface TabbedFormTabsProps {
  children?: ReactNode;
  /** 탭을 고르면 그 탭의 값(위치와 맞추면 경로, 아니면 순서 문자열)을 받는다. */
  onChange?: (value: string) => void;
  syncWithLocation?: boolean;
  tabsWithErrors?: string[];
  url?: string;
  value?: string | number;
}

/** 탭의 경로. path가 있으면 그것, 없으면 순서이고 첫 탭은 빈 경로다. */
export const getTabbedFormTabFullPath = (
  tab: ReactElement<{ path?: string }>,
  index: number,
): string => (tab.props.path != null ? tab.props.path : index > 0 ? index.toString() : "");

/**
 * TabbedForm의 기본 탭 머리. 위치와 맞추면 Astryx 탐색 탭(링크)이고 고른 탭은 URL의 나머지 경로다.
 * 맞추지 않으면 패널을 바꾸는 role="tablist"다.
 */
export function TabbedFormTabs({
  children,
  onChange,
  syncWithLocation,
  value,
}: TabbedFormTabsProps) {
  const params = useParams();
  // params['*']는 뿌리 경로 뒤의 나머지이고 탭 경로와 맞춘다.
  const tabValue = params["*"] ?? "";
  return (
    <TabList
      value={syncWithLocation ? tabValue : String(value ?? 0)}
      onChange={(selected) => onChange?.(selected)}
      hasDivider
      {...(syncWithLocation ? {} : { role: "tablist" })}
    >
      {Children.map(children, (tab, index) =>
        isValidElement(tab)
          ? cloneElement(tab as ReactElement<Record<string, unknown>>, {
              intent: "header",
              value: syncWithLocation
                ? getTabbedFormTabFullPath(tab as ReactElement<{ path?: string }>, index)
                : index,
              syncWithLocation,
            })
          : null,
      )}
    </TabList>
  );
}
