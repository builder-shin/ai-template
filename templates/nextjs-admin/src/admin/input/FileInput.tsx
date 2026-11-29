import {
  FileInput as AstryxFileInput,
  type FileInputProps as AstryxFileInputProps,
} from "@astryxdesign/core/FileInput";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { RecordContextProvider, shallowEqual, useInput, useTranslate } from "ra-core";
import { Children, isValidElement, type ComponentType, type ReactNode } from "react";
import { ImageInputPreview } from "./ImageInputPreview";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

/** 값 항목. 새로 고른 파일은 rawFile·src(객체 URL)·title(파일 이름)을 갖는다. */
type FileValue = any; // 사유: react-admin과 같이 rawFile 항목과 저장된 레코드를 함께 받는다

export type FileInputProps = CommonInputProps & {
  /** react-dropzone Accept 형식(`{ "image/*": [".png"] }`)이다. */
  accept?: Record<string, readonly string[]> | undefined;
  children?: ReactNode;
  labelMultiple?: string;
  labelSingle?: string;
  maxSize?: number | undefined;
  minSize?: number | undefined;
  multiple?: boolean;
  /** react-dropzone 옵션 자리. Astryx FileInput props에 그대로 넘긴다. */
  options?: Partial<AstryxFileInputProps>;
  onRemove?: (file: FileValue) => void;
  /** Astryx 자리표시자가 문자열이라 문자열만 받는다. */
  placeholder?: string | undefined;
  removeIcon?: ComponentType | undefined;
  validateFileRemoval?: (file: FileValue) => boolean | Promise<boolean>;
};

/** react-dropzone Accept를 input accept 문자열로 바꾼다. */
const acceptText = (accept: FileInputProps["accept"]) =>
  accept &&
  Object.entries(accept)
    .flatMap(([type, extensions]) => [type, ...extensions])
    .join(",");

// 고른 File을 react-admin 값 구조로 바꾼다.
const transformFile = (file: unknown) =>
  file instanceof File ? { rawFile: file, src: URL.createObjectURL(file), title: file.name } : file;

export function FileInput(props: FileInputProps) {
  const {
    accept,
    children,
    disabled,
    format,
    labelMultiple = "ra.input.file.upload_several",
    labelSingle = "ra.input.file.upload_single",
    maxSize,
    minSize,
    multiple = false,
    options,
    onRemove: onRemoveProp,
    parse,
    placeholder,
    readOnly,
    removeIcon,
    validateFileRemoval,
  } = props;
  const translate = useTranslate();
  const transformFiles = (files: unknown) => {
    if (!files) return multiple ? [] : null;
    return Array.isArray(files) ? files.map(transformFile) : transformFile(files);
  };
  const input = useInput({
    ...props,
    format: format || transformFiles,
    parse: parse || transformFiles,
  });
  const {
    field: { onChange, onBlur, value },
  } = input;
  const { containerClassName, ...parts } = useInputParts(props, input);
  const files: FileValue[] = value ? (Array.isArray(value) ? value : [value]) : [];

  const onDrop = (newFiles: File[]) => {
    onChange(multiple ? [...files, ...newFiles] : newFiles[0]);
    onBlur();
  };
  const onRemove = (file: FileValue) => async () => {
    if (validateFileRemoval) {
      try {
        await validateFileRemoval(file);
      } catch {
        return;
      }
    }
    onChange(multiple ? files.filter((item) => !shallowEqual(item, file)) : null);
    onBlur();
    onRemoveProp?.(file);
  };

  const child = children && isValidElement(Children.only(children)) ? children : undefined;
  return (
    <VStack gap={1} className={containerClassName}>
      <AstryxFileInput
        // react-admin과 같이 options를 먼저 펼쳐 값·onChange 연결은 덮이지 않는다.
        {...options}
        {...parts}
        id={input.id}
        mode="dropzone"
        // 고른 파일은 아래 미리보기가 보인다. Astryx의 파일 이름·지우기 버튼은 validateFileRemoval을 거치지 않는다.
        value={null}
        onChange={(picked) => {
          // 모두 거절되면 Astryx가 null을 준다. react-dropzone처럼 값을 그대로 둔다.
          const list = (Array.isArray(picked) ? picked : picked ? [picked] : []).filter(
            (file) => minSize === undefined || file.size >= minSize,
          );
          if (list.length) onDrop(list);
        }}
        isMultiple={multiple}
        isDisabled={Boolean(disabled || readOnly)}
        placeholder={placeholder ?? translate(multiple ? labelMultiple : labelSingle)}
        {...(accept ? { accept: acceptText(accept)! } : {})}
        {...(maxSize === undefined ? {} : { maxSize })}
      />
      {children ? (
        <HStack gap={2} wrap="wrap" className="previews">
          {files.map((file, index) => (
            <ImageInputPreview
              key={index}
              file={file}
              onRemove={onRemove(file)}
              className="RaFileInput-removeButton"
              removeIcon={removeIcon}
            >
              <RecordContextProvider value={file}>{child}</RecordContextProvider>
            </ImageInputPreview>
          ))}
        </HStack>
      ) : null}
    </VStack>
  );
}
