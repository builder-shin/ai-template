import { Avatar } from "@astryxdesign/core/Avatar";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useAuthProvider, useGetIdentity, UserMenuContextProvider, useTranslate } from "ra-core";
import { useMemo, useState, type ReactNode } from "react";
import { Logout } from "./Logout";

export interface UserMenuProps {
  children?: ReactNode;
  className?: string;
  label?: string;
  icon?: ReactNode;
}

export function UserMenu({
  children,
  className,
  label = "ra.auth.user_menu",
  icon,
}: UserMenuProps) {
  const translate = useTranslate();
  const authProvider = useAuthProvider();
  const { identity } = useGetIdentity();
  const [open, setOpen] = useState(false);
  const context = useMemo(() => ({ onClose: () => setOpen(false) }), []);
  const items = children === undefined ? authProvider ? <Logout /> : null : children;
  if (!items) return null;
  const name = translate(label, { _: label });
  return (
    <UserMenuContextProvider value={context}>
      <DropdownMenu
        className={className}
        alignment="end"
        isMenuOpen={open}
        onOpenChange={setOpen}
        renderTrigger={(trigger) =>
          icon ? (
            <IconButton {...trigger} label={name} icon={icon} variant="ghost" />
          ) : (
            <Avatar
              {...trigger}
              aria-label={name}
              name={identity?.fullName ?? name}
              {...(identity?.avatar ? { src: identity.avatar } : {})}
            />
          )
        }
      >
        {items}
      </DropdownMenu>
    </UserMenuContextProvider>
  );
}
