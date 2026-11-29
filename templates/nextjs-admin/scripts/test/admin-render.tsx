import { render, screen } from "@testing-library/react";
import { onTestFinished, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";
import {
  Admin,
  AdminContext,
  memoryStore,
  testDataProvider,
  TestMemoryRouter,
  type AdminProps,
  type AuthProvider,
  type DataProvider,
  type GetListParams,
  type I18nProvider,
  type RaRecord,
  type Store,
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
  store?: Store;
}

/** 화면 부품을 메모리 라우터·store와 Astryx provider 안에 그린다. */
export function renderAdmin(ui: ReactElement, options: RenderAdminOptions = {}) {
  const { authProvider, initialEntries } = options;
  return render(
    <TestMemoryRouter {...(initialEntries ? { initialEntries } : {})}>
      <AdminContext
        dataProvider={options.dataProvider ?? testDataProvider()}
        i18nProvider={options.i18nProvider ?? createI18nProvider()}
        store={options.store ?? memoryStore()}
        theme={testTheme}
        {...(authProvider ? { authProvider } : {})}
      >
        {ui}
      </AdminContext>
    </TestMemoryRouter>,
  );
}

const matches = (record: RaRecord, filter: Record<string, unknown>) =>
  Object.entries(filter).every(([key, value]) =>
    key === "q"
      ? Object.values(record).some((field) => String(field).includes(String(value)))
      : String(record[key]).includes(String(value)),
  );

const sameId = (a: unknown, b: unknown) => String(a) === String(b); // URL의 id는 문자열이다
const copy = <T,>(record: T): T => structuredClone(record);

function compare(a: unknown, b: unknown) {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * 문서 예제용 메모리 dataProvider. 필터는 부분 일치(q는 모든 필드), 정렬과 쪽 나누기를 한다.
 * 받은 db를 바꾸며, 돌려주는 레코드는 사본이다.
 */
export function memoryDataProvider(db: Record<string, RaRecord[]>): DataProvider {
  const rows = (resource: string) => (db[resource] ??= []);
  const find = (resource: string, id: unknown) => rows(resource).find((r) => sameId(r.id, id));
  const nextId = (resource: string) =>
    Math.max(
      0,
      ...rows(resource)
        .map((r) => Number(r.id))
        .filter(Number.isFinite),
    ) + 1;
  const list = (source: RaRecord[], { filter = {}, sort, pagination }: Partial<GetListParams>) => {
    const data = source.filter((r) => matches(r, filter));
    if (sort?.field) {
      const sign = sort.order === "DESC" ? -1 : 1;
      data.sort((a, b) => sign * compare(a[sort.field], b[sort.field]));
    }
    const { page, perPage } = pagination ?? { page: 1, perPage: 10 };
    return {
      data: data.slice((page - 1) * perPage, page * perPage).map(copy),
      total: data.length,
    } as never;
  };
  return testDataProvider({
    getList: async (resource, params) => list(rows(resource), params),
    // target은 부분 일치가 아니라 같은 id다.
    getManyReference: async (resource, { target, id, ...params }) =>
      list(
        rows(resource).filter((r) => sameId(r[target], id)),
        params,
      ),
    getOne: async (resource, { id }) => {
      const record = find(resource, id);
      if (!record) throw new Error(`${resource} ${String(id)} not found`);
      return { data: copy(record) } as never;
    },
    getMany: async (resource, { ids }) =>
      ({
        data: ids.flatMap((id) => {
          const record = find(resource, id);
          return record ? [copy(record)] : [];
        }),
      }) as never,
    update: async (resource, { id, data }) => {
      const record = find(resource, id);
      if (!record) throw new Error(`${resource} ${String(id)} not found`);
      Object.assign(record, copy(data));
      return { data: copy(record) } as never;
    },
    updateMany: async (resource, { ids, data }) => {
      for (const id of ids) {
        const record = find(resource, id);
        if (record) Object.assign(record, copy(data));
      }
      return { data: ids } as never;
    },
    create: async (resource, { data }) => {
      const record = { ...copy(data), id: nextId(resource) };
      rows(resource).push(record);
      return { data: copy(record) } as never;
    },
    delete: async (resource, { id }) => {
      const record = find(resource, id);
      if (!record) throw new Error(`${resource} ${String(id)} not found`);
      db[resource] = rows(resource).filter((r) => r !== record);
      return { data: copy(record) } as never;
    },
    deleteMany: async (resource, { ids }) => {
      db[resource] = rows(resource).filter((r) => !ids.some((id) => sameId(r.id, id)));
      return { data: ids } as never;
    },
  });
}

export interface RenderAppOptions extends Partial<AdminProps> {
  path?: string;
}

/** 문서 예제의 <Admin>을 메모리 라우터·store로 그린다. theme은 testTheme이다. */
export function renderAdminApp(
  children: ReactNode,
  { path = "/", ...props }: RenderAppOptions = {},
) {
  return render(
    <TestMemoryRouter initialEntries={[path]}>
      <Admin
        dataProvider={testDataProvider()}
        i18nProvider={createI18nProvider()}
        store={memoryStore()}
        theme={testTheme}
        {...props}
      >
        {children}
      </Admin>
    </TestMemoryRouter>,
  );
}

/**
 * 토스트 카드에 보이는 문구. Astryx는 토스트 문구를 document.body의 aria-live 영역에도 옮겨 적고,
 * 그 영역은 cleanup 뒤에도 남으므로 뺀다.
 */
export const toastTexts = (text: string) =>
  screen.queryAllByText(text).filter((element) => !element.closest("[aria-live]"));

/**
 * 원인이 라이브러리에 있어 그 시험에서 기대하는 콘솔 출력만 삼킨다. 맞지 않는 출력은 그대로 내고,
 * 시험이 끝나면 되돌린다. 나지 않을 수도 있는 출력(타이밍에 따라 나는 경고)에 쓴다.
 */
export function ignoreConsole(method: "error" | "warn", ...patterns: string[]) {
  const original = console[method].bind(console);
  const spy = vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
    const text = args.map(String).join(" ");
    if (!patterns.some((pattern) => text.includes(pattern))) original(...args);
  });
  onTestFinished(() => spy.mockRestore());
  return spy;
}
