import type { ReactNode } from "react";

export interface TabPanelProps {
  children?: ReactNode;
  className?: string | undefined;
  id?: string;
  /** 이 패널을 여는 탭의 id(aria-labelledby). */
  labelledBy?: string;
  /**
   * 기본 tabpanel. 탭 머리가 role="tablist"가 아니라 링크 탐색(nav)이면 region을 준다.
   * react-admin 패널은 role이 없고, 이름(aria-labelledby)이 있는 section은 region이다.
   */
  role?: "tabpanel" | "region";
  selected: boolean;
}

/**
 * 고르지 않아도 그려 두는 탭 패널(G17). 입력이 폼에 남아 값·검증이 이어진다.
 * Astryx 스택의 display가 hidden 속성을 덮으므로, display를 정하지 않는 section이 숨김을 맡는다.
 * 레이아웃은 children의 Astryx 컴포넌트가 한다.
 */
export function TabPanel({
  children,
  className,
  id,
  labelledBy,
  role = "tabpanel",
  selected,
}: TabPanelProps) {
  return (
    <section
      role={role}
      id={id}
      aria-labelledby={labelledBy}
      hidden={!selected}
      className={className}
    >
      {children}
    </section>
  );
}
