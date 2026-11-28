import { Card } from "@astryxdesign/core/Card";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack, StackItem } from "@astryxdesign/core/Stack";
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
 * 편집 모드에서 자식을 색 있는 Card로 감싸고 편집 버튼을 붙인다. 누르면 검사기에 editor를 그린다.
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

  // 편집 모드를 바꿔도 자식이 다시 마운트되지 않게 감싸는 모양은 늘 같고 props만 바꾼다(react-admin Root와 같다).
  return (
    <PreferenceKeyContextProvider value={prefixedPreferenceKey}>
      <Card
        variant={isEnabled ? (isEditorOpen ? "orange" : "yellow") : "transparent"}
        padding={isEnabled ? 0.5 : 0}
        className={[
          ConfigurableClasses.root,
          isEnabled ? ConfigurableClasses.editMode : "",
          isEnabled && isEditorOpen ? ConfigurableClasses.editorActive : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <HStack gap={1} vAlign="start">
          <StackItem size="fill">{children}</StackItem>
          {isEnabled ? (
            <IconButton
              label={translate(openButtonLabel, { _: openButtonLabel })}
              icon={<Icon icon="ra:configure" />}
              variant="ghost"
              size="sm"
              onClick={handleOpenEditor}
            />
          ) : null}
        </HStack>
      </Card>
    </PreferenceKeyContextProvider>
  );
}
