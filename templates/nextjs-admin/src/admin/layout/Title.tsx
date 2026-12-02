import { useResourceContext, useTranslate, type TitleComponent } from "ra-core";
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

const find = (id = "react-admin-title") =>
  typeof document === "undefined" ? null : document.getElementById(id);

/** 본문 머리의 TitlePortal(#react-admin-title)에 제목을 그린다. 문자열은 번역한다.
 * 리소스 문맥에 `resources.<이름>.description` 문구가 있으면 제목 아래(#react-admin-description)에 설명도 그린다. */
export function Title({ preferenceKey, ...props }: TitleProps) {
  const [container, setContainer] = useState(find);
  const [descriptionContainer, setDescriptionContainer] = useState(() =>
    find("react-admin-description"),
  );
  const resource = useResourceContext();
  const translate = useTranslate();
  const description = resource ? translate(`resources.${resource}.description`, { _: "" }) : "";
  // 첫 렌더에는 앱 바가 아직 없을 수 있어 마운트 뒤 다시 찾는다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin Title처럼 마운트 뒤 한 번 DOM 자리를 다시 찾는다.
    setContainer((current) => (current && document.body.contains(current) ? current : find()));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: 설명 자리도 같은 이유로 마운트 뒤 다시 찾는다.
    setDescriptionContainer((current) =>
      current && document.body.contains(current) ? current : find("react-admin-description"),
    );
  }, []);
  if (!container) return null;
  return (
    <>
      {createPortal(
        preferenceKey === false ? (
          <PageTitle {...props} />
        ) : (
          <PageTitleConfigurable {...props} {...(preferenceKey ? { preferenceKey } : {})} />
        ),
        container,
      )}
      {descriptionContainer && description ? createPortal(description, descriptionContainer) : null}
    </>
  );
}
