import { DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { useAuthState, useLogout, useTranslate } from "ra-core";
import type { ReactNode } from "react";

export interface LogoutProps {
  className?: string;
  redirectTo?: string;
  icon?: ReactNode;
}

/** UserMenu 안의 로그아웃 항목 */
export function Logout({ className, redirectTo, icon }: LogoutProps) {
  const { authenticated } = useAuthState();
  const translate = useTranslate();
  const logout = useLogout();
  if (!authenticated) return null;
  return (
    <DropdownMenuItem
      className={className}
      icon={icon}
      label={translate("ra.auth.logout", { _: "Logout" })}
      onClick={() => logout(null, redirectTo, false)}
    />
  );
}
