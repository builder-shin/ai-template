import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/Stack";
import {
  usePreference,
  usePreferenceInput,
  useResourceContext,
  useSetInspectorTitle,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { Configurable, customizeLabel } from "../preferences/Configurable";
import { SimpleList, type SimpleListProps } from "./SimpleList";

export interface SimpleListConfigurableProps<
  RecordType extends RaRecord = RaRecord,
> extends SimpleListProps<RecordType> {
  /** preference 키. 기본은 `<resource>.SimpleList`이다. */
  preferenceKey?: string;
}

function PreferenceTextInput({ name, label }: { name: string; label: string }) {
  const field = usePreferenceInput(name, "");
  return (
    <TextInput
      label={label}
      size="sm"
      width="100%"
      value={field.value ?? ""}
      onChange={(_, event) => field.onChange(event)}
      onBlur={field.onBlur}
      onKeyDown={field.onKeyDown}
    />
  );
}

function SimpleListEditor() {
  useSetInspectorTitle("ra.configurable.SimpleList.title", { _: "List" });
  const translate = useTranslate();
  return (
    <VStack gap={1}>
      <PreferenceTextInput
        name="primaryText"
        label={translate("ra.configurable.SimpleList.primaryText", { _: "Primary Text" })}
      />
      <PreferenceTextInput
        name="secondaryText"
        label={translate("ra.configurable.SimpleList.secondaryText", { _: "Secondary Text" })}
      />
      <PreferenceTextInput
        name="tertiaryText"
        label={translate("ra.configurable.SimpleList.tertiaryText", { _: "Tertiary Text" })}
      />
    </VStack>
  );
}

/** 편집 모드에서 주·보조·세부 텍스트 틀을 바꿀 수 있는 SimpleList. */
export function SimpleListConfigurable<RecordType extends RaRecord = RaRecord>({
  preferenceKey,
  ...props
}: SimpleListConfigurableProps<RecordType>) {
  const resource = useResourceContext(props);
  const translate = useTranslate();
  return (
    <Configurable
      editor={<SimpleListEditor />}
      preferenceKey={preferenceKey || `${resource}.SimpleList`}
      openButtonLabel={customizeLabel(
        translate,
        translate("ra.configurable.SimpleList.title", { _: "List" }),
      )}
    >
      <SimpleListWithPreferences<RecordType> {...props} />
    </Configurable>
  );
}

function SimpleListWithPreferences<RecordType extends RaRecord>(
  props: SimpleListProps<RecordType>,
) {
  const [primaryText] = usePreference<string>("primaryText");
  const [secondaryText] = usePreference<string>("secondaryText");
  const [tertiaryText] = usePreference<string>("tertiaryText");
  return (
    <SimpleList<RecordType>
      {...props}
      primaryText={primaryText || props.primaryText}
      secondaryText={secondaryText || props.secondaryText}
      tertiaryText={tertiaryText || props.tertiaryText}
    />
  );
}
