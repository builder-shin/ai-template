import { Link as AstryxLink } from "@astryxdesign/core/Link";
import type { LinkBaseProps } from "ra-core";
import type { MouseEvent, ReactNode } from "react";

export interface LinkProps {
  to: LinkBaseProps["to"];
  children?: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent) => void;
}

/** ra-core 라우터 링크(LinkBase)를 Astryx Link로 그린다. Admin의 LinkProvider가 LinkBase로 보낸다. */
export function Link({ to, children, className, onClick }: LinkProps) {
  const href =
    typeof to === "string" ? to : `${to.pathname ?? ""}${to.search ?? ""}${to.hash ?? ""}`;
  return (
    <AstryxLink href={href} className={className} {...(onClick ? { onClick } : {})}>
      {children}
    </AstryxLink>
  );
}
