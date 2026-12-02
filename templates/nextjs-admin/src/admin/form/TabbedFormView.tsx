import { VStack } from "@astryxdesign/core/Stack";
import {
  useLocation,
  useMatchPath,
  useResourceContext,
  useRouterProvider,
  useSplatPathBase,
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
import {
  TabbedFormTabs,
  getTabbedFormTabFullPath,
  type TabbedFormTabsProps,
} from "./TabbedFormTabs";
import { TabbedFormIdPrefixContext, TabbedFormSyncContext } from "./tabbedFormSync";
import { Toolbar } from "./Toolbar";

export interface TabbedFormViewProps {
  children?: ReactNode;
  className?: string;
  formRootPathname?: string;
  resource?: string;
  syncWithLocation?: boolean;
  tabs?: ReactElement<TabbedFormTabsProps>;
  toolbar?: ReactNode;
}

const defaultTabs = <TabbedFormTabs />;
const defaultToolbar = <Toolbar />;

/** 탭 머리, 모든 탭의 입력 묶음, 툴바를 차례로 둔다. 고르지 않은 탭도 그려 두고 숨긴다. */
export function TabbedFormView(props: TabbedFormViewProps) {
  const {
    children,
    className,
    formRootPathname,
    syncWithLocation = true,
    tabs = defaultTabs,
    toolbar = defaultToolbar,
  } = props;
  const { Route, Routes } = useRouterProvider();
  const location = useLocation();
  const matchPath = useMatchPath();
  const resource = useResourceContext(props);
  const [tabValue, setTabValue] = useState(0);
  const splatPathBase = useSplatPathBase();
  const idPrefix = `form-${useId()}`;

  const handleTabChange = (value: string) => {
    if (!syncWithLocation) setTabValue(Number(value));
    tabs.props.onChange?.(value);
  };

  const renderTabHeaders = () =>
    cloneElement(
      tabs,
      {
        onChange: handleTabChange,
        syncWithLocation,
        ...(formRootPathname !== undefined ? { url: formRootPathname } : {}),
        value: tabValue,
      },
      children,
    );

  return (
    <TabbedFormSyncContext value={syncWithLocation}>
      <TabbedFormIdPrefixContext value={idPrefix}>
        <VStack
          className={["tabbed-form", className].filter(Boolean).join(" ")}
          gap={2}
          maxWidth={640}
        >
          {syncWithLocation ? (
            <Routes>
              <Route path="/*" element={renderTabHeaders()} />
            </Routes>
          ) : (
            renderTabHeaders()
          )}
          {Children.map(children, (tab, index) => {
            if (!isValidElement(tab)) return null;
            const tabPath = getTabbedFormTabFullPath(tab as ReactElement<{ path?: string }>, index);
            const hidden = syncWithLocation
              ? !matchPath(`${splatPathBase}/${tabPath}`, location.pathname)
              : tabValue !== index;
            return cloneElement(tab as ReactElement<Record<string, unknown>>, {
              intent: "content",
              resource,
              hidden,
              value: syncWithLocation ? tabPath : index,
            });
          })}
          {toolbar !== false ? toolbar : null}
        </VStack>
      </TabbedFormIdPrefixContext>
    </TabbedFormSyncContext>
  );
}
