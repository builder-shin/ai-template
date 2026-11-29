import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Thumbnail } from "@astryxdesign/core/Thumbnail";
import { useFieldValue, useTranslate, type ExtractRecordPaths, type HintedString } from "ra-core";
import { getPath, useTitleValue } from "./FileField";
import type { FieldProps } from "./TextField";

export interface ImageFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  src?: string;
  title?: HintedString<ExtractRecordPaths<RecordType>>;
}

const image = (src: string | undefined, title: string | undefined) => (
  <Thumbnail {...(src ? { src } : {})} {...(title ? { alt: title } : {})} />
);

export function ImageField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: ImageFieldProps<RecordType>,
) {
  const { className, emptyText, src, title } = props;
  const sourceValue = useFieldValue(props);
  const titleValue = useTitleValue(props);
  const translate = useTranslate();
  if (!sourceValue) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  if (Array.isArray(sourceValue)) {
    return (
      <HStack as="ul" gap={1} wrap="wrap" className={className ?? ""}>
        {sourceValue.map((file, index) => (
          <HStack as="li" key={index}>
            {image(
              src ? getPath(file, src, title) : title,
              title ? getPath(file, title, title) : title,
            )}
          </HStack>
        ))}
      </HStack>
    );
  }
  return <HStack className={className ?? ""}>{image(sourceValue.toString(), titleValue)}</HStack>;
}
