import { ReferenceArrayInputBase, type ReferenceArrayInputBaseProps } from "ra-core";
import { Children } from "react";
import { AutocompleteArrayInput } from "./AutocompleteArrayInput";

export type ReferenceArrayInputProps = ReferenceArrayInputBaseProps;

const defaultChildren = <AutocompleteArrayInput />;

/** react-admin ReferenceArrayInput. 기본 자식은 AutocompleteArrayInput이다(offline 기본값은 Task 18). */
export function ReferenceArrayInput(props: ReferenceArrayInputProps) {
  const { children = defaultChildren, ...rest } = props;
  if (Children.count(children) !== 1)
    throw new Error(
      "<ReferenceArrayInput> only accepts a single child (like <AutocompleteArrayInput>)",
    );
  return <ReferenceArrayInputBase {...rest}>{children}</ReferenceArrayInputBase>;
}
