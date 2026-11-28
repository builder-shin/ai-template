import type { ReactNode } from "react";

export interface TabPanelProps {
  children?: ReactNode;
  className?: string | undefined;
  id?: string;
  /** 이 패널을 여는 탭의 id(aria-labelledby). */
  labelledBy?: string;
  selected: boolean;
}

/**
 * 고르지 않아도 그려 두는 탭 패널(G17). 입력이 폼에 남아 값·검증이 이어진다.
 * Astryx 스택의 display가 hidden 속성을 덮으므로, display를 정하지 않는 section이 숨김을 맡는다.
 * 레이아웃은 children의 Astryx 컴포넌트가 한다.
 */
export function TabPanel({ children, className, id, labelledBy, selected }: TabPanelProps) {
  return (
    <section
      role="tabpanel"
      id={id}
      aria-labelledby={labelledBy}
      hidden={!selected}
      className={className}
    >
      {children}
    </section>
  );
}
