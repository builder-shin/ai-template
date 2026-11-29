import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  getSafeUrl,
  useFieldValue,
  useTranslate,
  type ExtractRecordPaths,
  type HintedString,
} from "ra-core";
import { stopPropagation } from "./EmailField";
import type { FieldProps } from "./TextField";

export interface FileFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  src?: string;
  title?: HintedString<ExtractRecordPaths<RecordType>>;
  target?: string;
  download?: boolean | string;
  ping?: string;
  rel?: string;
}

/** lodash get처럼 점 경로를 읽고 값이 없으면 fallback이다. */
export function getPath(value: unknown, path: string, fallback?: string): string | undefined {
  const result = path
    .split(".")
    .reduce<unknown>((current, key) => (current as Record<string, unknown> | null)?.[key], value);
  return result === undefined ? fallback : String(result);
}

/** 단일 값의 제목: title이 기록의 경로면 그 값, 아니면 title 글자다. */
export function useTitleValue(props: { title?: string | undefined }) {
  const value = useFieldValue({ ...props, source: props.title ?? "" });
  return props.title ? (value?.toString() ?? props.title) : undefined;
}

export function FileField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: FileFieldProps<RecordType>,
) {
  const { className, emptyText, title, src, target, download, ping, rel } = props;
  const sourceValue = useFieldValue(props);
  const titleValue = useTitleValue(props);
  const translate = useTranslate();
  // react-admin처럼 라우터를 거치지 않는 a다. Astryx Link가 받지 않는 앵커 속성은 a로 넘긴다.
  const anchor = (href: string | undefined, fileTitle: string | undefined) => (
    <Link
      as="a"
      {...(href ? { href } : {})}
      {...({ title: fileTitle, ping } as object)}
      {...(target ? { target } : {})}
      {...(download !== undefined ? { download } : {})}
      {...(rel ? { rel } : {})}
      onClick={stopPropagation}
    >
      {fileTitle ?? ""}
    </Link>
  );

  if (!sourceValue) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  if (Array.isArray(sourceValue)) {
    return (
      <VStack as="ul" gap={0.5} className={className ?? ""}>
        {sourceValue.map((file, index) => (
          <HStack as="li" key={index}>
            {anchor(
              getSafeUrl((src ? getPath(file, src, title) : title) ?? ""),
              title ? getPath(file, title, title) : title,
            )}
          </HStack>
        ))}
      </VStack>
    );
  }
  return (
    <HStack className={className ?? ""}>
      {anchor(getSafeUrl(sourceValue.toString()), titleValue)}
    </HStack>
  );
}
