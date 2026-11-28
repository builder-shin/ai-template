"use client";

import { Admin } from "@/admin";
import { defaultThemeSlug, themes } from "@/astryx-themes";
import { createAuthProvider } from "@/providers/auth";
import { createDataProvider } from "@/providers/data";
import { createI18nProvider } from "@/providers/i18n";
import type { ResourceDeclaration } from "@/providers/resource";

// 리소스 선언은 Task 13에서 src/resources에서 가져온다.
const declarations: readonly ResourceDeclaration[] = [];
const i18nProvider = createI18nProvider();
const locale = () => i18nProvider.getLocale();
const dataProvider = createDataProvider({
  declarations,
  translate: i18nProvider.translate,
  locale,
});
const authProvider = createAuthProvider({ declarations, locale });

export default function AdminApp() {
  return (
    <Admin
      dataProvider={dataProvider}
      authProvider={authProvider}
      i18nProvider={i18nProvider}
      theme={themes[defaultThemeSlug]}
      title="app.title"
      // ra-core의 운영 모드 사용량 전송(외부 이미지 요청)을 끈다.
      disableTelemetry
    />
  );
}
