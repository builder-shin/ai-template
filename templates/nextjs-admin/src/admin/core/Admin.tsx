import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { LayerProvider } from "@astryxdesign/core/Layer";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme, type DefinedTheme } from "@astryxdesign/core/theme";
import {
  CoreAdminContext,
  CoreAdminUI,
  localStorageStore,
  useLocaleState,
  type CoreAdminContextProps,
  type CoreAdminUIProps,
} from "ra-core";
import { createElement, useMemo, type ComponentType, type ReactNode } from "react";
import { AuthCallback } from "../auth/AuthCallback";
import { Login } from "../auth/Login";
import { AccessDenied } from "../layout/AccessDenied";
import { AuthenticationError } from "../layout/AuthenticationError";
import { Error } from "../layout/Error";
import { Layout } from "../layout/Layout";
import { LoadingPage } from "../layout/LoadingPage";
import { NotFound } from "../layout/NotFound";
import { Notification } from "../layout/Notification";
import { listReorderKo } from "./astryx-ko";
import { withRaIcons } from "./icons";
import { RouterLink } from "./RouterLink";
import { DefaultThemeContext, useTheme } from "./useTheme";

// Astryx 내부 문구(D14). 영어는 Astryx에 들어 있다.
const astryxMessages = { ko: { ...koKR, ...listReorderKo } };

export interface AdminContextProps extends Omit<CoreAdminContextProps, "children"> {
  children?: ReactNode;
  /** Astryx 빌드 테마. 기본값이 없다. 앱은 src/astryx-themes.ts의 테마를 넘긴다. */
  theme: DefinedTheme;
  defaultTheme?: "light" | "dark";
}

export interface AdminUIProps extends CoreAdminUIProps {
  notification?: ComponentType;
}

export interface AdminProps extends Omit<AdminContextProps, "children">, AdminUIProps {}

/** 테마 모드·로케일은 ra-core store에서 읽으므로 CoreAdminContext 안에서 그린다. */
function AstryxProviders({ theme, children }: { theme: DefinedTheme; children: ReactNode }) {
  const [mode] = useTheme();
  const [locale] = useLocaleState();
  const themed = useMemo(() => withRaIcons(theme), [theme]);
  return (
    <Theme theme={themed} mode={mode}>
      <InternationalizationProvider locale={locale} messages={astryxMessages}>
        <LayerProvider>
          <LinkProvider component={RouterLink}>{children}</LinkProvider>
        </LayerProvider>
      </InternationalizationProvider>
    </Theme>
  );
}

export function AdminContext({ theme, defaultTheme, children, ...rest }: AdminContextProps) {
  return (
    <CoreAdminContext {...rest}>
      <DefaultThemeContext.Provider value={defaultTheme}>
        <AstryxProviders theme={theme}>{children}</AstryxProviders>
      </DefaultThemeContext.Provider>
    </CoreAdminContext>
  );
}

export function AdminUI({
  accessDenied = AccessDenied,
  authCallbackPage = AuthCallback,
  authenticationError = AuthenticationError,
  catchAll = NotFound,
  error = Error,
  layout = Layout,
  loading = LoadingPage,
  loginPage = Login,
  notification = Notification,
  ...rest
}: AdminUIProps) {
  return (
    <>
      <CoreAdminUI
        accessDenied={accessDenied}
        authCallbackPage={authCallbackPage}
        authenticationError={authenticationError}
        catchAll={catchAll}
        error={error}
        layout={layout}
        loading={loading}
        loginPage={loginPage}
        {...rest}
      />
      {createElement(notification)}
    </>
  );
}

const defaultStore = localStorageStore();

/** react-admin Admin. AdminContext와 AdminUI를 합친 것이다(ra-core가 모르는 props는 양쪽이 무시한다). */
export function Admin({ store = defaultStore, children, ...props }: AdminProps) {
  return (
    <AdminContext {...props} store={store}>
      <AdminUI {...props}>{children}</AdminUI>
    </AdminContext>
  );
}
