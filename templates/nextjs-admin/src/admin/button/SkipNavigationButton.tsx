import { Button } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useTranslate } from "ra-core";
import { useEffect, useRef, useState, type MouseEvent } from "react";

export interface SkipNavigationButtonProps {
  className?: string;
  label?: string;
  onClick?: (event: MouseEvent) => void;
}

const skipToContent = () => {
  if (typeof document === "undefined") return;
  const element = document.getElementById("main-content");
  if (!element) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        'No element with id "main-content" was found. Ensure the element that contains your main content has an id of "main-content".',
      );
    }
    return;
  }
  element.setAttribute("tabIndex", "-1");
  element.focus();
  element.blur();
  element.removeAttribute("tabIndex");
};

/**
 * `#main-content`로 포커스를 옮긴다. 포커스를 받았을 때만 보인다.
 * CSS 없이 하려고 포커스 전에는 VisuallyHidden 안에 두고, 포커스를 받으면 꺼내 다시 포커스한다.
 */
export function SkipNavigationButton({
  className,
  label = "ra.navigation.skip_nav",
  onClick,
}: SkipNavigationButtonProps) {
  const translate = useTranslate();
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (visible) ref.current?.focus();
  }, [visible]);
  const button = (
    <Button
      ref={ref}
      className={["skip-nav-button", className].filter(Boolean).join(" ")}
      label={translate(label, { _: label })}
      variant="primary"
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      onClick={(event) => {
        skipToContent();
        onClick?.(event);
      }}
    />
  );
  return visible ? button : <VisuallyHidden>{button}</VisuallyHidden>;
}
