import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import { useTranslate } from "ra-core";
import { useState } from "react";
import { TextInput, type TextInputProps } from "./TextInput";

export type PasswordInputProps = TextInputProps & { initiallyVisible?: boolean };

/** Astryx TextInput에는 끝 장식 자리가 없어 보이기 전환 버튼을 입력 옆에 둔다. */
export function PasswordInput({ initiallyVisible = false, ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(initiallyVisible);
  const translate = useTranslate();
  return (
    <HStack gap={1} vAlign="end">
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
