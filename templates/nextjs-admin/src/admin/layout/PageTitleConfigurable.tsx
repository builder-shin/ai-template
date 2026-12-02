import { Text } from "@astryxdesign/core/Text";
import {
  useLocation,
  usePreference,
  useRecordContext,
  useTranslate,
  type TitleComponent,
} from "ra-core";
import type { ReactNode } from "react";
import { Configurable, useRegionCustomizeLabel } from "../preferences/Configurable";
import { PageTitleEditor } from "./PageTitleEditor";

export interface PageTitleConfigurableProps {
  className?: string | undefined;
  defaultTitle?: TitleComponent | undefined;
  preferenceKey?: string | undefined;
  title?: ReactNode;
}

/** 편집 모드에서 제목을 바꿀 수 있는 페이지 제목. 기본 키는 `<경로>.title`이다. */
export function PageTitleConfigurable({ preferenceKey, ...props }: PageTitleConfigurableProps) {
  const { pathname } = useLocation();
  const openButtonLabel = useRegionCustomizeLabel("ra.configurable.PageTitle.title", "Title");
  return (
    <Configurable
      editor={<PageTitleEditor />}
      preferenceKey={preferenceKey || `${pathname}.title`}
      openButtonLabel={openButtonLabel}
    >
      <PageTitleConfigurableInner {...props} />
    </Configurable>
  );
}

function PageTitleConfigurableInner({
  className,
  defaultTitle,
  title,
}: PageTitleConfigurableProps) {
  const [titleFromPreferences] = usePreference();
  const translate = useTranslate();
  const record = useRecordContext();
  if (typeof titleFromPreferences === "string") {
    return (
      <Text type="inherit" className={className}>
        {translate(titleFromPreferences, { ...record, _: titleFromPreferences })}
      </Text>
    );
  }
  return <PageTitle className={className} defaultTitle={defaultTitle} title={title} />;
}

/** 문자열 제목은 번역한다(M1 Title과 같다). */
export function PageTitle({ className, defaultTitle, title }: PageTitleConfigurableProps) {
  const translate = useTranslate();
  const value = title || defaultTitle;
  return (
    <Text type="inherit" className={className}>
      {typeof value === "string" ? translate(value, { _: value }) : value}
    </Text>
  );
}
