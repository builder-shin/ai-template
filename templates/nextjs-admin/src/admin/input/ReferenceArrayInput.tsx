import { ReferenceArrayInputBase, type ReferenceArrayInputBaseProps } from "ra-core";
import { Children } from "react";
import { Offline } from "../layout/Offline";
import { AutocompleteArrayInput } from "./AutocompleteArrayInput";

export type ReferenceArrayInputProps = ReferenceArrayInputBaseProps;

const defaultChildren = <AutocompleteArrayInput />;
const defaultOffline = <Offline variant="inline" />;

/** react-admin ReferenceArrayInput. 기본 자식은 AutocompleteArrayInput이다(offline 기본값은 `<Offline variant="inline"/>`). */
export function ReferenceArrayInput(props: ReferenceArrayInputProps) {
  const { children = defaultChildren, offline = defaultOffline, ...rest } = props;
  if (Children.count(children) !== 1)
    throw new Error(
      "<ReferenceArrayInput> only accepts a single child (like <AutocompleteArrayInput>)",
    );
  return (
    <ReferenceArrayInputBase {...rest} offline={offline}>
      {children}
    </ReferenceArrayInputBase>
  );
}
