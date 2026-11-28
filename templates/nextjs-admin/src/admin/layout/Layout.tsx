import { AppShell } from "@astryxdesign/core/AppShell";
import { Suspense, type ComponentType, type ReactNode } from "react";
import { AppBar, type AppBarProps } from "./AppBar";
import { Inspector } from "../preferences/Inspector";
import { Loading } from "./Loading";
import { Menu, type MenuProps } from "./Menu";
import { Sidebar, type SidebarProps } from "./Sidebar";

export interface LayoutProps {
  children?: ReactNode;
  className?: string;
  appBar?: ComponentType<AppBarProps>;
  menu?: ComponentType<MenuProps>;
  sidebar?: ComponentType<SidebarProps>;
}

export function Layout({
  children,
  className,
  appBar: AppBarComponent = AppBar,
  menu: MenuComponent = Menu,
  sidebar: SidebarComponent = Sidebar,
}: LayoutProps) {
  return (
    <AppShell
      className={className}
      contentPadding={4}
      topNav={<AppBarComponent />}
      sideNav={
        <SidebarComponent>
          <MenuComponent />
        </SidebarComponent>
      }
    >
      <Suspense fallback={<Loading />}>{children}</Suspense>
      <Inspector />
    </AppShell>
  );
}
