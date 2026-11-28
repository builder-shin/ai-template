import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import {
  AdminContext,
  memoryStore,
  testDataProvider,
  TestMemoryRouter,
  type AuthProvider,
  type DataProvider,
  type I18nProvider,
} from "@/admin";
import { createI18nProvider } from "@/providers/i18n";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import "@astryxdesign/theme-neutral/theme.css";

// 화면층 테스트는 providers를 직접 가져올 수 없어 여기서 다시 낸다.
export { createI18nProvider };

/** Admin의 theme은 필수다. 테스트는 앱과 같은 빌드 테마를 넘긴다. */
export const testTheme = neutralTheme;

export interface RenderAdminOptions {
  dataProvider?: DataProvider;
  authProvider?: AuthProvider;
  i18nProvider?: I18nProvider;
  initialEntries?: string[];
}

/** 화면 부품을 메모리 라우터·store와 Astryx provider 안에 그린다. */
export function renderAdmin(ui: ReactElement, options: RenderAdminOptions = {}) {
  const { authProvider, initialEntries } = options;
  return render(
    <TestMemoryRouter {...(initialEntries ? { initialEntries } : {})}>
      <AdminContext
        dataProvider={options.dataProvider ?? testDataProvider()}
        i18nProvider={options.i18nProvider ?? createI18nProvider()}
        store={memoryStore()}
        theme={testTheme}
        {...(authProvider ? { authProvider } : {})}
      >
        {ui}
      </AdminContext>
    </TestMemoryRouter>,
  );
}
