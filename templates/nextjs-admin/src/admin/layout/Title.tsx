import { Text } from "@astryxdesign/core/Text";
import { useTranslate, type TitleComponent } from "ra-core";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface TitleProps {
  className?: string;
  defaultTitle?: TitleComponent;
  title?: ReactNode;
}

const find = () =>
  typeof document === "undefined" ? null : document.getElementById("react-admin-title");

/** 앱 바의 TitlePortal(#react-admin-title)에 제목을 그린다. 문자열은 번역한다. */
export function Title({ className, defaultTitle, title }: TitleProps) {
  const translate = useTranslate();
  const [container, setContainer] = useState(find);
  // 첫 렌더에는 앱 바가 아직 없을 수 있어 마운트 뒤 다시 찾는다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin Title처럼 마운트 뒤 한 번 DOM 자리를 다시 찾는다.
    setContainer((current) => (current && document.body.contains(current) ? current : find()));
  }, []);
  if (!container) return null;
  const value = title || defaultTitle;
  return createPortal(
    <Text className={className}>
      {typeof value === "string" ? translate(value, { _: value }) : value}
    </Text>,
    container,
  );
}
