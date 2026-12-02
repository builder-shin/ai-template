import { AppShell } from "@astryxdesign/core/AppShell";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Suspense, type ComponentType, type ReactNode } from "react";
import { AppBar, type AppBarProps } from "./AppBar";
import { Inspector } from "../preferences/Inspector";
import { Loading } from "./Loading";
import { Menu, type MenuProps } from "./Menu";
import { Sidebar, type SidebarProps } from "./Sidebar";
import { TitlePortal } from "./TitlePortal";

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
      <VStack gap={1} paddingBlockEnd={4}>
        <TitlePortal />
        {/* Title이 resources.<이름>.description을 그려 넣는 자리 */}
        <Text id="react-admin-description" color="secondary">
          {null}
        </Text>
      </VStack>
      <Suspense fallback={<Loading />}>{children}</Suspense>
      <Inspector />
    </AppShell>
  );
}
