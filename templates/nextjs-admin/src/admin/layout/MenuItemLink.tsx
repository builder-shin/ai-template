import { SideNavItem } from "@astryxdesign/core/SideNav";
import { useBasename, useMatch, useTranslate, type LinkBaseProps } from "ra-core";
import { createContext, useContext, useRef, type MouseEvent, type ReactNode } from "react";
import { KeyboardShortcut } from "./KeyboardShortcut";
import { useKeyboardShortcut } from "./useKeyboardShortcut";
import { useMediaQuery } from "./useMediaQuery";
import { useSidebarState } from "./useSidebarState";

/** Menu의 dense를 항목 크기로 넘긴다. */
export const MenuDenseContext = createContext(false);

export interface MenuItemLinkProps {
  to: LinkBaseProps["to"];
  primaryText?: string;
  leftIcon?: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent) => void;
  keyboardShortcut?: string;
  keyboardShortcutRepresentation?: ReactNode;
  /** 받지만 쓰지 않는다. 접힌 사이드바의 툴팁은 Astryx SideNav가 그린다. */
  tooltipProps?: unknown;
  /** @deprecated react-admin과 같이 쓰지 않는다. */
  sidebarIsOpen?: boolean;
}

const toPath = (to: LinkBaseProps["to"]) =>
  typeof to === "string" ? to : `${to.pathname ?? ""}${to.search ?? ""}${to.hash ?? ""}`;

/** 사이드바 메뉴 항목. 작은 화면에서 누르면 사이드바를 닫는다. */
export function MenuItemLink({
  to,
  primaryText,
  leftIcon,
  className,
  onClick,
  keyboardShortcut,
  keyboardShortcutRepresentation,
}: MenuItemLinkProps) {
  const dense = useContext(MenuDenseContext);
  const translate = useTranslate();
  const basename = useBasename();
  const itemRef = useRef<HTMLElement>(null);
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const [, setOpen] = useSidebarState();
  const href = toPath(to);
  const path = typeof to === "string" ? to : (to.pathname ?? "");
  const match = useMatch({ path, end: path === `${basename}/` });
  // react-admin처럼 항목을 눌러 작은 화면 사이드바 닫기와 onClick을 함께 탄다.
  useKeyboardShortcut(keyboardShortcut, () => itemRef.current?.click());
  return (
    <SideNavItem
      ref={itemRef}
      className={className}
      label={primaryText ? translate(primaryText, { _: primaryText }) : ""}
      href={href}
      icon={leftIcon}
      size={dense ? "sm" : "md"}
      isSelected={!!match}
      onClick={(event) => {
        if (isSmall) setOpen(false);
        onClick?.(event);
      }}
      {...(keyboardShortcut
        ? {
            endContent: keyboardShortcutRepresentation ?? (
              <KeyboardShortcut keyboardShortcut={keyboardShortcut} />
            ),
          }
        : {})}
    />
  );
}
