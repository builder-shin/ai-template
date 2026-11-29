import { IconButton } from "@astryxdesign/core/IconButton";
import { useTranslate } from "ra-core";
import type { MouseEvent, ReactNode } from "react";
import { linkProps, type ButtonProps } from "./Button";

export interface IconButtonWithTooltipProps {
  /** 아이콘이다. */
  children?: ReactNode;
  className?: string | undefined;
  disabled?: boolean;
  /** MUI와 달리 문자열만 받는다(Astryx IconButton label·tooltip). */
  label: string;
  onClick?: (event: MouseEvent) => void;
  size?: ButtonProps["size"];
  to?: ButtonProps["to"];
}

const sizes = { small: "sm", medium: "md", large: "lg" } as const;

/** 번역한 label을 접근 이름과 툴팁으로 쓰는 아이콘 버튼. */
export function IconButtonWithTooltip({
  children,
  className,
  disabled = false,
  label,
  onClick,
  size = "medium",
  to,
}: IconButtonWithTooltipProps) {
  const translate = useTranslate();
  const translated = translate(label, { _: label });
  return (
    <IconButton
      className={className}
      icon={children}
      isDisabled={disabled}
      label={translated}
      size={sizes[size]}
      tooltip={translated}
      variant="ghost"
      {...(onClick ? { onClick } : {})}
      {...linkProps(to)}
    />
  );
}
