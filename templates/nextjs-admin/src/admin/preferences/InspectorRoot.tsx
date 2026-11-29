import { Text } from "@astryxdesign/core/Text";
import { useSetInspectorTitle, useTranslate } from "ra-core";

export type InspectorRootProps = Record<string, never>;

/** 편집기를 고르기 전의 검사기 내용. */
export function InspectorRoot() {
  const translate = useTranslate();
  useSetInspectorTitle("ra.configurable.inspector.title", { _: "Inspector" });
  return (
    <Text>
      {translate("ra.configurable.inspector.content", {
        _: "Hover the application UI elements to configure them",
      })}
    </Text>
  );
}
