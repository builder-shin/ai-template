import { Card } from "@astryxdesign/core/Card";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import { PreferenceKeyContextProvider, usePreferencesEditor, useTranslate } from "ra-core";
import { cloneElement, useEffect, useRef, type ReactElement } from "react";

export interface ConfigurableProps {
  children: ReactElement;
  editor: ReactElement;
  preferenceKey: string;
  openButtonLabel?: string;
  className?: string;
}

export const ConfigurableClasses = {
  root: "RaConfigurable-root",
  editMode: "RaConfigurable-editMode",
  editorActive: "RaConfigurable-editorActive",
};

/**
 * 편집 모드에서 자식을 테두리로 감싸고 편집 버튼을 붙인다. 누르면 검사기에 editor를 그린다.
 * 자식과 editor는 `preferences.<preferenceKey>` 문맥으로 usePreference를 쓴다.
 */
export function Configurable({
  children,
  editor,
  preferenceKey,
  openButtonLabel = "ra.configurable.customize",
  className,
}: ConfigurableProps) {
  const prefixedPreferenceKey = `preferences.${preferenceKey}`;
  const context = usePreferencesEditor();
  const translate = useTranslate();
  const {
    isEnabled,
    setEditor,
    preferenceKey: currentPreferenceKey,
    setPreferenceKey,
  } = context ?? {};
  const isEditorOpen = prefixedPreferenceKey === currentPreferenceKey;
  const editorOpenRef = useRef(isEditorOpen);

  useEffect(() => {
    editorOpenRef.current = isEditorOpen;
  }, [isEditorOpen]);

  // 열린 편집기의 Configurable이 사라지면 편집기를 내린다(react-admin과 같다).
  useEffect(
    () => () => {
      if (!editorOpenRef.current) return;
      setPreferenceKey?.(null);
      setEditor?.(null);
    },
    [setEditor, setPreferenceKey],
  );

  if (!context) return children;

  const handleOpenEditor = () => {
    // key로 편집기를 새로 마운트해 비제어 입력이 이전 키의 값을 들고 있지 않게 한다.
    setEditor?.(
      cloneElement(editor as ReactElement<{ preferenceKey?: string }>, {
        preferenceKey: prefixedPreferenceKey,
        key: prefixedPreferenceKey,
      }),
    );
    setPreferenceKey?.(prefixedPreferenceKey);
  };

  return (
    <PreferenceKeyContextProvider value={prefixedPreferenceKey}>
      {isEnabled ? (
        <Card
          variant={isEditorOpen ? "orange" : "yellow"}
          padding={0.5}
          className={[
            ConfigurableClasses.root,
            ConfigurableClasses.editMode,
            isEditorOpen ? ConfigurableClasses.editorActive : "",
            className ?? "",
          ].join(" ")}
        >
          <HStack gap={1} vAlign="start">
            {children}
            <IconButton
              label={translate(openButtonLabel, { _: openButtonLabel })}
              icon={<Icon icon="ra:configure" />}
              variant="ghost"
              size="sm"
              onClick={handleOpenEditor}
            />
          </HStack>
        </Card>
      ) : (
        children
      )}
    </PreferenceKeyContextProvider>
  );
}
