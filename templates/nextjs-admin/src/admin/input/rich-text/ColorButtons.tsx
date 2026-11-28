import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { useTranslate } from "ra-core";
import { Square } from "lucide-react";
import {
  createElement,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
  type SVGProps,
} from "react";
import { palette, paletteHues, paletteShades } from "./palette";
import { useTiptapEditor } from "./useTiptapEditor";
import { astryxSize, type RichTextButtonProps } from "./size";

type ColorType = "font" | "background";

// 견본 그림은 색마다 한 번 만들어 Icon에 넘긴다. 다시 그려도 같은 컴포넌트라 SVG가 바뀌지 않는다.
const swatches = new Map<string, (props: SVGProps<SVGSVGElement>) => ReactElement>();
function swatch(color: string) {
  let icon = swatches.get(color);
  if (!icon) {
    icon = (props) => createElement(Square, { ...props, fill: color });
    swatches.set(color, icon);
  }
  return icon;
}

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

  // react-admin과 같이 고른 색 값 그대로 저장한다(G18).
  const select = (color: string) => {
    if (colorType === "font") editor?.chain().focus().setColor(color).run();
    else editor?.chain().focus().toggleHighlight({ color }).run();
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
          <VStack gap={0.5}>
            {paletteShades.map((shade) => (
              <HStack key={shade} gap={0.5}>
                {paletteHues.map((hue) => {
                  const color = palette[hue][shade];
                  return (
                    <IconButton
                      key={hue}
                      label={`${translate(`ra.tiptap.palette.${hue}`, { _: hue })} ${shade}`}
                      // 견본 안은 저장할 색 그대로 칠하고, 테두리는 글자색이라 밝은 색(회색·노랑 100)도 보인다.
                      icon={<Icon icon={swatch(color)} />}
                      variant="ghost"
                      size="sm"
                      onClick={() => select(color)}
                    />
                  );
                })}
              </HStack>
            ))}
          </VStack>
        }
      />
    </>
  );
};
