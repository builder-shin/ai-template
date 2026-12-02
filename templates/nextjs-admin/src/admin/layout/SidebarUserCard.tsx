import { Avatar } from "@astryxdesign/core/Avatar";
import { SideNavHeading } from "@astryxdesign/core/SideNav";
import { useAuthProvider, useGetIdentity, UserMenuContextProvider, useTranslate } from "ra-core";
import { useMemo, type ReactNode } from "react";
import { Logout } from "./Logout";

export interface SidebarUserCardProps {
  className?: string;
  children?: ReactNode;
}

/** 사이드바 아래의 사용자 카드. 아바타·이름·이메일을 보이고 누르면 UserMenu와 같은 항목이 열린다. */
export function SidebarUserCard({ children }: SidebarUserCardProps) {
  const translate = useTranslate();
  const authProvider = useAuthProvider();
  const { identity } = useGetIdentity();
  const context = useMemo(() => ({ onClose: () => undefined }), []);
  const items = children === undefined ? authProvider ? <Logout /> : null : children;
  if (!items) return null;
  const name = identity?.fullName ?? translate("ra.auth.user_menu", { _: "Profile" });
  const email = (identity as { email?: unknown } | undefined)?.email;
  return (
    <UserMenuContextProvider value={context}>
      <SideNavHeading
        heading={name}
        icon={
          <Avatar name={name} {...(identity?.avatar ? { src: identity.avatar } : {})} size="sm" />
        }
        {...(typeof email === "string" ? { subheading: email } : {})}
        menu={items}
      />
    </UserMenuContextProvider>
  );
}
