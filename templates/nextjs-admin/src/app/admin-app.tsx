"use client";

import { Admin, Resource } from "@/admin";
import { defaultThemeSlug, themes } from "@/astryx-themes";
import { createAuthProvider } from "@/providers/auth";
import { createDataProvider } from "@/providers/data";
import { createI18nProvider } from "@/providers/i18n";
import { declarations, files, posts, users } from "@/resources";
import { BrowserRouter } from "react-router-dom";

const i18nProvider = createI18nProvider();
const locale = () => i18nProvider.getLocale();
const dataProvider = createDataProvider({
  declarations,
  translate: i18nProvider.translate,
  locale,
});
const authProvider = createAuthProvider({ declarations, locale });

export default function AdminApp() {
  // ra-core 기본은 HashRouter다. [[...rest]] 페이지가 모든 경로를 받으므로 경로 URL을 쓴다.
  return (
    <BrowserRouter>
      <Admin
        dataProvider={dataProvider}
        authProvider={authProvider}
        i18nProvider={i18nProvider}
        theme={themes[defaultThemeSlug]}
        title="app.title"
        // ra-core의 운영 모드 사용량 전송(외부 이미지 요청)을 끈다.
        disableTelemetry
      >
        <Resource {...posts} />
        <Resource {...users} />
        <Resource {...files} />
      </Admin>
    </BrowserRouter>
  );
}
