import { VStack } from "@astryxdesign/core/Stack";
import {
  OptionalRecordContextProvider,
  useRecordContext,
  useRouterProvider,
  type RaRecord,
} from "ra-core";
import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { TabPanel } from "../core/TabPanel";
import { Tab, TabIdPrefixContext, type TabProps } from "./Tab";
import {
  TabbedShowLayoutTabs,
  getShowLayoutTabFullPath,
  type TabbedShowLayoutTabsProps,
} from "./TabbedShowLayoutTabs";

export interface TabbedShowLayoutProps {
  children: ReactNode;
  className?: string;
  record?: RaRecord;
  rootPath?: string;
  spacing?: TabProps["spacing"];
  syncWithLocation?: boolean;
  tabs?: ReactElement<TabbedShowLayoutTabsProps>;
  value?: unknown;
}

const defaultTabs = <TabbedShowLayoutTabs />;

/**
 * 필드를 탭으로 나눈 상세 레이아웃. 자식은 `<TabbedShowLayout.Tab>`이다.
 * 고른 탭만 그린다(react-admin과 같다). 기본으로 고른 탭을 URL과 맞춘다.
 */
export function TabbedShowLayout(props: TabbedShowLayoutProps) {
  const { children, className, spacing, syncWithLocation = true, tabs = defaultTabs } = props;
  const { Route, Routes, Outlet } = useRouterProvider();
  const record = useRecordContext(props);
  const [tabValue, setTabValue] = useState(0);
  const idPrefix = `show-${useId()}`;
  const tabsOfLayout = Children.toArray(children).filter(isValidElement) as ReactElement<
    Record<string, unknown>
  >[];
  if (!record) return null;

  const handleTabChange = (value: string) => {
    if (!syncWithLocation) setTabValue(Number(value));
  };
  const content = (tab: ReactElement<Record<string, unknown>>) =>
    cloneElement(tab, { context: "content", ...(spacing !== undefined ? { spacing } : {}) });
  const headers = (
    <TabIdPrefixContext value={idPrefix}>
      {cloneElement(
        tabs,
        { onChange: handleTabChange, syncWithLocation, value: tabValue },
        tabsOfLayout,
      )}
    </TabIdPrefixContext>
  );

  return (
    <OptionalRecordContextProvider {...(props.record ? { value: props.record } : {})}>
      <VStack className={className ?? ""} gap={2}>
        {syncWithLocation ? (
          <Routes>
            <Route
              path="/*"
              element={
                <>
                  {headers}
                  <VStack className="RaTabbedShowLayout-content" paddingBlock={1} paddingInline={2}>
                    <Outlet />
                  </VStack>
                </>
              }
            >
              {tabsOfLayout.map((tab, index) => (
                <Route
                  key={index}
                  path={getShowLayoutTabFullPath(tab as ReactElement<{ path?: string }>, index)}
                  element={content(tab)}
                />
              ))}
            </Route>
          </Routes>
        ) : (
          <>
            {headers}
            <VStack className="RaTabbedShowLayout-content" paddingBlock={1} paddingInline={2}>
              {tabsOfLayout[tabValue] ? (
                <TabPanel
                  id={`${idPrefix}-tabpanel-${tabValue}`}
                  labelledBy={`${idPrefix}-tabheader-${tabValue}`}
                  selected
                >
                  {content(tabsOfLayout[tabValue])}
                </TabPanel>
              ) : null}
            </VStack>
          </>
        )}
      </VStack>
    </OptionalRecordContextProvider>
  );
}

TabbedShowLayout.Tab = Tab;
