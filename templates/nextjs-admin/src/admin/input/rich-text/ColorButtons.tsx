import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { HStack } from "@astryxdesign/core/Stack";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { useTranslate } from "ra-core";
import { useRef, useState, type RefObject } from "react";
import { useTiptapEditor } from "./useTiptapEditor";
import { astryxSize, type RichTextButtonProps } from "./size";

// react-admin의 MUI 팔레트(7색 × 5단계 hex) 대신 같은 7색의 Astryx 토큰을 쓴다.
// 저장값이 토큰이라 밝은·어두운 테마를 따라간다. 토큰이 없는 곳에서는 글자색을 물려받는다.
const hues = ["gray", "red", "orange", "yellow", "green", "blue", "purple"] as const;

type ColorType = "font" | "background";

export type ColorButtonsProps = RichTextButtonProps;

export const ColorButtons = ({ size }: ColorButtonsProps) => {
  const translate = useTranslate();
  const editor = useTiptapEditor();
  const anchor = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [colorType, setColorType] = useState<ColorType>("font");
  const disabled = !editor || !editor.isEditable;

  const show = (type: ColorType) => {
    setColorType(type);
    setOpen(true);
  };

  const select = (hue: (typeof hues)[number]) => {
    if (colorType === "font") editor?.chain().focus().setColor(`var(--color-text-${hue})`).run();
    else
      editor
        ?.chain()
        .focus()
        .toggleHighlight({ color: `var(--color-background-${hue})` })
        .run();
    setOpen(false);
  };

  const label = (type: ColorType) =>
    type === "font"
      ? translate("ra.tiptap.color", { _: "Color" })
      : translate("ra.tiptap.highlight", { _: "Highlight" });

  return (
    <>
      <HStack ref={anchor} gap={0.5}>
        {(["font", "background"] as const).map((type) => (
          <ToggleButton
            key={type}
            label={label(type)}
            size={astryxSize(size)}
            icon={<Icon icon={type === "font" ? "ra:color" : "ra:highlight"} />}
            isIconOnly
            isDisabled={disabled}
            isPressed={open && colorType === type}
            onPressedChange={() => show(type)}
          />
        ))}
      </HStack>
      <Popover
        anchorRef={anchor as RefObject<HTMLElement>}
        isOpen={open}
        onOpenChange={setOpen}
        label={label(colorType)}
        closeButtonLabel={translate("ra.action.close")}
        padding={1}
        content={
          <HStack gap={0.5}>
            {hues.map((hue) => (
              <IconButton
                key={hue}
                label={translate(`ra.tiptap.palette.${hue}`, { _: hue })}
                icon={<Icon icon="ra:swatch" color={hue} />}
                variant="ghost"
                size="sm"
                onClick={() => select(hue)}
              />
            ))}
          </HStack>
        }
      />
    </>
  );
};
