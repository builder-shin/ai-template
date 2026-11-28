import { ReferenceInputBase, type ReferenceInputBaseProps } from "ra-core";
import { AutocompleteInput } from "./AutocompleteInput";

export interface ReferenceInputProps extends ReferenceInputBaseProps {
  /** 검증은 자식 입력에 둔다. */
  validate?: never;
  [key: string]: unknown;
}

const defaultChildren = <AutocompleteInput />;

/** react-admin ReferenceInput. 기본 자식은 AutocompleteInput이다(offline 기본값은 Task 18). */
export function ReferenceInput(props: ReferenceInputProps) {
  const { children = defaultChildren, ...rest } = props;
  if (props.validate && process.env.NODE_ENV !== "production")
    throw new Error(
      "<ReferenceInput> does not accept a validate prop. Set the validate prop on the child instead.",
    );
  return <ReferenceInputBase {...rest}>{children}</ReferenceInputBase>;
}
