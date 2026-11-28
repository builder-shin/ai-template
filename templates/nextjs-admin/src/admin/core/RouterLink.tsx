import { LinkBase, type LinkBaseProps } from "ra-core";

/** Astryx LinkProvider의 링크. Astryx가 주는 href를 ra-core 라우터의 to로 넘긴다. */
export function RouterLink({ href, ...rest }: Omit<LinkBaseProps, "to"> & { href: string }) {
  return <LinkBase to={href} {...rest} />;
}
