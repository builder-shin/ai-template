import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import { useTranslate } from "ra-core";
import { useState } from "react";
import { TextInput, type TextInputProps } from "./TextInput";

export type PasswordInputProps = TextInputProps & { initiallyVisible?: boolean };

/** Astryx TextInput에는 끝 장식 자리가 없어 보이기 전환 버튼을 입력 옆에 둔다. */
/** className은 react-admin(끝 장식이 든 TextField 루트)처럼 입력과 버튼을 담은 바깥 요소에 붙는다. */
export function PasswordInput({
  className,
  initiallyVisible = false,
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(initiallyVisible);
  const translate = useTranslate();
  return (
    <HStack
      gap={1}
      vAlign="end"
      className={["RaPasswordInput", className].filter(Boolean).join(" ")}
    >
      <TextInput type={visible ? "text" : "password"} {...rest} />
      <IconButton
        label={translate(
          visible ? "ra.input.password.toggle_visible" : "ra.input.password.toggle_hidden",
        )}
        icon={<Icon icon={visible ? "ra:visibility" : "ra:visibilityOff"} />}
        variant="ghost"
        onClick={() => setVisible(!visible)}
      />
    </HStack>
  );
}
