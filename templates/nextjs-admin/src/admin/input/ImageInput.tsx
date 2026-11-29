import { FileInput, type FileInputProps } from "./FileInput";

export type ImageInputProps = FileInputProps;

/** 그림만 받는 FileInput. react-admin과 같이 accept 기본값은 없고 문구만 다르다. */
export function ImageInput(props: ImageInputProps) {
  return (
    <FileInput
      labelMultiple="ra.input.image.upload_several"
      labelSingle="ra.input.image.upload_single"
      {...props}
    />
  );
}
