"use client";

import { Admin, Layout, Resource, useAuthState, useLogout, type LayoutProps } from "@/admin";
import { defaultThemeSlug, themes } from "@/astryx-themes";
import { createAuthProvider } from "@/providers/auth";
import { createDataProvider } from "@/providers/data";
import { createI18nProvider } from "@/providers/i18n";
import { connectRealtime } from "@/providers/realtime";
import { declarations, resources } from "@/resources";
import { QueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useEffectEvent } from "react";
import { BrowserRouter } from "react-router-dom";

const i18nProvider = createI18nProvider();
const locale = () => i18nProvider.getLocale();
const dataProvider = createDataProvider({
  declarations,
  translate: i18nProvider.translate,
  locale,
});
const authProvider = createAuthProvider({ declarations, locale });
const queryClient = new QueryClient();
const RealtimeUrlContext = createContext("");

/**
 * 인증된 화면에서만 실시간에 붙는다. 로그인 화면은 Layout 밖이라 티켓을 요청하지 않는다(D12).
 * 이 hook은 관찰만 한다(logoutOnFailure false). 로그아웃은 ra처럼 화면의 useAuthenticated가 맡고,
 * 사용자 정의 경로는 <Authenticated>로 감싼다.
 */
function RealtimeLayout(props: LayoutProps) {
  const url = useContext(RealtimeUrlContext);
  const { authenticated } = useAuthState(undefined, false);
  const logout = useLogout();
  // 세션이 끝났으면 ra 로그아웃 경로로 store·쿼리 캐시를 비우고 /login으로 간다.
  const sessionEnded = useEffectEvent(() => {
    authProvider.invalidate();
    authProvider.checkAuth({}).catch(() => logout());
  });
  useEffect(() => {
    if (!authenticated) return;
    return connectRealtime({
      url,
      locale,
      // 권한이 바뀌면 canAccess·getIdentity·checkAuth를 다시 돌려 메뉴·화면에 바로 반영한다.
      onMeUpdated() {
        authProvider.invalidate();
        void queryClient.invalidateQueries({ queryKey: ["auth"] });
      },
      onSessionEnded: () => sessionEnded(),
    });
  }, [url, authenticated]);
  return <Layout {...props} />;
}

export default function AdminApp({ realtimeUrl }: { realtimeUrl: string }) {
  // ra-core 기본은 HashRouter다. [[...rest]] 페이지가 모든 경로를 받으므로 경로 URL을 쓴다.
  return (
    <RealtimeUrlContext value={realtimeUrl}>
      <BrowserRouter>
        <Admin
          dataProvider={dataProvider}
          authProvider={authProvider}
          i18nProvider={i18nProvider}
          queryClient={queryClient}
          layout={RealtimeLayout}
          theme={themes[defaultThemeSlug]}
          title="app.title"
          // ra-core의 운영 모드 사용량 전송(외부 이미지 요청)을 끈다.
          disableTelemetry
        >
          {resources.map((resource) => (
            <Resource key={resource.name} {...resource} />
          ))}
        </Admin>
      </BrowserRouter>
    </RealtimeUrlContext>
  );
}
