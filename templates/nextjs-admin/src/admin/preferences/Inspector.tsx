import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import {
  PreferenceKeyContextProvider,
  usePreferencesEditor,
  useRemoveItemsFromStore,
  useTranslate,
} from "ra-core";
import { Fragment, useState } from "react";
import { InspectorRoot } from "./InspectorRoot";

export type InspectorProps = Record<string, never>;

export const InspectorClasses = {
  modal: "RaInspector-modal",
  title: "RaInspector-title",
  content: "RaInspector-content",
};

/** 편집 모드에서 열리는 끝쪽 Drawer. 고른 Configurable의 편집기를 그린다. 닫으면 편집 모드가 꺼진다. */
export function Inspector() {
  const { isEnabled, disable, title, titleOptions, editor, preferenceKey } = usePreferencesEditor();
  const removeItems = useRemoveItemsFromStore(preferenceKey);
  const translate = useTranslate();
  const [version, setVersion] = useState(0);

  const handleReset = () => {
    removeItems();
    // 편집기를 다시 그려 기본값을 읽게 한다.
    setVersion((value) => value + 1);
  };

  return (
    <Drawer
      isOpen={isEnabled}
      onOpenChange={(isOpen) => isOpen || disable()}
      label={translate("ra.configurable.inspector.title", { _: "Inspector" })}
      side="end"
      hasScrim={false}
      width={300}
    >
      <Layout
        header={
          <DrawerHeader
            className={InspectorClasses.title}
            title={title ? translate(title, titleOptions) : ""}
            onOpenChange={(isOpen) => isOpen || disable()}
            {...(preferenceKey
              ? {
                  endContent: (
                    <IconButton
                      label={translate("ra.action.remove")}
                      icon={<Icon icon="ra:delete" />}
                      variant="ghost"
                      size="sm"
                      onClick={handleReset}
                    />
                  ),
                }
              : {})}
          />
        }
        content={
          <LayoutContent className={InspectorClasses.content}>
            <Fragment key={version}>
              <PreferenceKeyContextProvider value={preferenceKey}>
                {editor || <InspectorRoot />}
              </PreferenceKeyContextProvider>
            </Fragment>
          </LayoutContent>
        }
      />
    </Drawer>
  );
}
