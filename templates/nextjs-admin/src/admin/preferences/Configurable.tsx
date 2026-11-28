import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import {
  PreferenceKeyContextProvider,
  useGetResourceLabel,
  usePreferencesEditor,
  useTranslate,
  type TranslateFunction,
} from "ra-core";
import { cloneElement, useEffect, useRef, type ReactElement } from "react";

export interface ConfigurableProps {
  children: ReactElement;
  editor: ReactElement;
  preferenceKey: string;
  openButtonLabel?: string;
  className?: string;
}

/**
 * 편집 버튼 이름. ra는 모든 영역이 "Customize"라 한 화면의 영역을 가르지 못한다. 기본 감싸개는 사람이 읽는
 * 영역 이름(폼·목록 등)을 openButtonLabel로 주고, 직접 쓴 Configurable은 preferenceKey를 이름으로 쓴다.
 */
export const customizeLabel = (translate: TranslateFunction, name: string) =>
  translate("ra.configurable.customize_with_name", {
    name,
    _: `${translate("ra.configurable.customize")} (%{name})`,
  });

/**
 * 기본 감싸개의 편집 버튼 이름. 영역 종류(폼·목록 등) 앞에 리소스 이름을 붙여
 * 한 화면에 같은 종류의 영역이 여럿이어도(예: 두 ReferenceManyField 표) 이름이 갈린다.
 */
export function useRegionCustomizeLabel(kind: string, fallback: string, resource?: string) {
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const region = translate(kind, { _: fallback });
  return customizeLabel(
    translate,
    resource ? `${getResourceLabel(resource, 1)} ${region}` : region,
  );
}

export const ConfigurableClasses = {
  root: "RaConfigurable-root",
  editMode: "RaConfigurable-editMode",
  editorActive: "RaConfigurable-editorActive",
};

/**
 * 편집 모드에서 자식 앞에 편집 버튼을 붙인다. 누르면 검사기에 editor를 그린다.
 * 자식과 editor는 `preferences.<preferenceKey>` 문맥으로 usePreference를 쓴다.
 */
export function Configurable({
  children,
  editor,
  preferenceKey,
  openButtonLabel,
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

  // 감싸는 요소를 두지 않는다. 편집 버튼은 자식 앞의 형제이고 자식은 늘 같은 자리라
  // 편집 모드를 바꿔도 다시 마운트되지 않으며, 편집 모드 밖의 배치(제목 말줄임 등)가 그대로다.
  return (
    <PreferenceKeyContextProvider value={prefixedPreferenceKey}>
      {isEnabled ? (
        <IconButton
          label={
            openButtonLabel
              ? translate(openButtonLabel, { _: openButtonLabel })
              : customizeLabel(translate, preferenceKey)
          }
          icon={<Icon icon="ra:configure" />}
          variant={isEditorOpen ? "primary" : "secondary"}
          size="sm"
          className={[
            ConfigurableClasses.root,
            ConfigurableClasses.editMode,
            isEditorOpen ? ConfigurableClasses.editorActive : "",
            className ?? "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={handleOpenEditor}
        />
      ) : null}
      {children}
    </PreferenceKeyContextProvider>
  );
}
