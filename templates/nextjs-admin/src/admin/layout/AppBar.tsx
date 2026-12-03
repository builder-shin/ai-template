import { HStack } from "@astryxdesign/core/Stack";
import { TopNav } from "@astryxdesign/core/TopNav";
import { useLocales } from "ra-core";
import { Children, type ReactNode } from "react";
import { CommandMenu } from "./CommandMenu";
import { LoadingIndicator } from "./LoadingIndicator";
import { LocalesMenuButton } from "./LocalesMenuButton";
import { SidebarToggleButton } from "./SidebarToggleButton";
import { ToggleThemeButton } from "./ToggleThemeButton";
import { UserMenu } from "./UserMenu";

export interface AppBarProps {
  children?: ReactNode;
  className?: string;
  toolbar?: ReactNode;
  userMenu?: ReactNode;
}

function DefaultToolbar() {
  const locales = useLocales();
  return (
    <>
      {locales.length > 1 ? <LocalesMenuButton /> : null}
      <ToggleThemeButton />
      <LoadingIndicator />
    </>
  );
}

export function AppBar({
  children,
  className,
  toolbar = <DefaultToolbar />,
  userMenu = <UserMenu />,
}: AppBarProps) {
  return (
    <TopNav
      className={className}
      heading={
        Children.count(children) === 0 ? (
          <HStack gap={2} vAlign="center">
            <SidebarToggleButton />
            <CommandMenu />
          </HStack>
        ) : (
          children
        )
      }
      endContent={
        <HStack gap={2} vAlign="center">
          {toolbar}
          {typeof userMenu === "boolean" ? userMenu ? <UserMenu /> : null : userMenu}
        </HStack>
      }
    />
  );
}
