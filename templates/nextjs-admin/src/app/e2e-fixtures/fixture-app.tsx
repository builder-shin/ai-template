"use client";

import {
  Admin,
  AppBar,
  ColumnsButton,
  Create,
  DataTable,
  Edit,
  InspectorButton,
  Layout,
  List,
  Resource,
  RichTextField,
  RichTextInput,
  Show,
  SimpleForm,
  SimpleFormConfigurable,
  SimpleShowLayout,
  TextInput,
  TitlePortal,
  TopToolbar,
  type DataProvider,
  type LayoutProps,
  type RaRecord,
} from "@/admin";
import { defaultThemeSlug, themes } from "@/astryx-themes";
import { createI18nProvider } from "@/providers/i18n";
import { BrowserRouter } from "react-router-dom";

// 부품 E2E 전용 화면(E2E_FIXTURES=1 빌드에만 있다). 인증 없이 메모리 데이터로 그린다.
const records: RaRecord[] = [
  {
    id: "1",
    name: "위젯",
    price: 1000,
    status: "draft",
    // 밑줄 두께가 화면 전체를 덮는 본문. RichTextField가 자기 상자 안에 가두는지 본다.
    body: '<p>본문</p><p><span style="text-decoration: underline 100vmax">넘침</span></p>',
  },
];

const dataProvider = {
  getList: async () => ({ data: records, total: records.length }),
  getOne: async (_resource: string, { id }: { id: RaRecord["id"] }) => ({
    data: records.find((record) => record.id === id)!,
  }),
  getMany: async (_resource: string, { ids }: { ids: RaRecord["id"][] }) => ({
    data: records.filter((record) => ids.includes(record.id)),
  }),
  update: async (_resource: string, { id, data }: { id: RaRecord["id"]; data: object }) => {
    const index = records.findIndex((record) => record.id === id);
    records[index] = { ...records[index]!, ...data };
    return { data: records[index]! };
  },
} as unknown as DataProvider;

const FixtureAppBar = () => (
  <AppBar>
    <TitlePortal />
    <InspectorButton />
  </AppBar>
);
const FixtureLayout = (props: LayoutProps) => <Layout {...props} appBar={FixtureAppBar} />;

const WidgetList = () => (
  <List
    actions={
      <TopToolbar>
        <ColumnsButton />
      </TopToolbar>
    }
  >
    <DataTable bulkActionButtons={false}>
      <DataTable.Col source="name" />
      <DataTable.Col source="price" />
      <DataTable.Col source="status" />
    </DataTable>
  </List>
);

const WidgetEdit = () => (
  <Edit>
    <SimpleForm>
      <RichTextInput source="body" />
    </SimpleForm>
  </Edit>
);

const WidgetShow = () => (
  <Show>
    <SimpleShowLayout>
      <RichTextField source="body" />
    </SimpleShowLayout>
  </Show>
);

// Inspector Drawer 안 끌기(M2 preferences.test.tsx와 같은 구성).
const WidgetCreate = () => (
  <Create>
    <SimpleFormConfigurable>
      <TextInput source="name" />
      <TextInput source="price" />
    </SimpleFormConfigurable>
  </Create>
);

export default function FixtureApp() {
  return (
    <BrowserRouter basename="/e2e-fixtures">
      <Admin
        dataProvider={dataProvider}
        i18nProvider={createI18nProvider()}
        layout={FixtureLayout}
        theme={themes[defaultThemeSlug]}
        disableTelemetry
      >
        <Resource
          name="widgets"
          list={WidgetList}
          edit={WidgetEdit}
          show={WidgetShow}
          create={WidgetCreate}
        />
      </Admin>
    </BrowserRouter>
  );
}
