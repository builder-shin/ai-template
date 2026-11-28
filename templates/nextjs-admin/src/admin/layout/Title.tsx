import type { TitleComponent } from "ra-core";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PageTitle, PageTitleConfigurable } from "./PageTitleConfigurable";

export interface TitleProps {
  className?: string;
  defaultTitle?: TitleComponent;
  title?: ReactNode;
  /** 제목 preference 키. 기본은 `<경로>.title`이고 false면 편집할 수 없다. */
  preferenceKey?: string | false;
}

const find = () =>
  typeof document === "undefined" ? null : document.getElementById("react-admin-title");

/** 앱 바의 TitlePortal(#react-admin-title)에 제목을 그린다. 문자열은 번역한다. */
export function Title({ preferenceKey, ...props }: TitleProps) {
  const [container, setContainer] = useState(find);
  // 첫 렌더에는 앱 바가 아직 없을 수 있어 마운트 뒤 다시 찾는다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin Title처럼 마운트 뒤 한 번 DOM 자리를 다시 찾는다.
    setContainer((current) => (current && document.body.contains(current) ? current : find()));
  }, []);
  if (!container) return null;
  return createPortal(
    preferenceKey === false ? (
      <PageTitle {...props} />
    ) : (
      <PageTitleConfigurable {...props} {...(preferenceKey ? { preferenceKey } : {})} />
    ),
    container,
  );
}
