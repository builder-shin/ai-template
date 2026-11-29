import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { useTranslate } from "ra-core";
import { isValidElement, type MouseEvent, type ReactElement, type ReactNode } from "react";

/** react-admin LocationDescriptor. 경로 조각과 라우터 state를 함께 준다. */
export interface LocationDescriptor {
  pathname?: string;
  search?: string;
  hash?: string;
  state?: unknown;
  replace?: boolean;
}

export interface ButtonProps {
  alignIcon?: "left" | "right";
  /** 아이콘이다(react-admin과 같다). */
  children?: ReactNode;
  className?: string;
  color?: "inherit" | "primary" | "secondary" | "success" | "error" | "info" | "warning";
  disabled?: boolean;
  /** MUI와 달리 문자열만 받는다(Astryx Button label). */
  label?: string;
  onClick?: (event: MouseEvent) => void;
  size?: "small" | "medium" | "large";
  to?: string | LocationDescriptor;
  type?: "button" | "submit" | "reset";
  variant?: "text" | "outlined" | "contained";
}

const sizes = { small: "sm", medium: "md", large: "lg" } as const;
const variants = { text: "ghost", outlined: "secondary", contained: "primary" } as const;

/**
 * Astryx Button은 href 밖의 props를 링크 컴포넌트(RouterLink → LinkBase)에 넘긴다.
 * 그 길로 라우터 state·replace를 싣는다.
 */
export function linkProps(to: string | LocationDescriptor | undefined) {
  if (to == null) return {};
  if (typeof to === "string") return { href: to };
  const { pathname = "", search = "", hash = "", state, replace } = to;
  return { href: `${pathname}${search}${hash}`, state, replace } as { href: string };
}

/** EditButton·ShowButton·ListButton·CloneButton이 이동 state에 싣는 값(react-admin과 같다). */
export const scrollState = (scrollToTop: boolean) =>
  scrollToTop ? { _scrollToTop: true } : undefined;

/** react-admin Button. label을 번역하고 children을 아이콘으로 그린다. to가 있으면 링크다. */
export function Button({
  alignIcon = "left",
  children,
  className,
  color = "primary",
  disabled = false,
  label = "",
  onClick,
  size = "small",
  to,
  type = "button",
  variant = "text",
}: ButtonProps) {
  const translate = useTranslate();
  return (
    <AstryxButton
      className={className}
      label={translate(label, { _: label })}
      icon={alignIcon === "left" ? children : undefined}
      endContent={
        alignIcon === "right" && isValidElement(children)
          ? (children as ReactElement<never>)
          : undefined
      }
      isDisabled={disabled}
      size={sizes[size]}
      type={type}
      variant={color === "error" ? "destructive" : variants[variant]}
      {...(onClick ? { onClick } : {})}
      {...linkProps(to)}
    />
  );
}
