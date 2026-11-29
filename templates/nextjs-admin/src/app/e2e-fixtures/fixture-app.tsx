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
  ShowBase,
  SimpleForm,
  SimpleFormConfigurable,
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
    // 칸 밖으로 넘치는 본문. 밑줄(그리기만)과, 정화를 통과하는 SVG의 누를 수 있는 큰 사각형이
    // 화면 전체로 넘친다. RichTextField가 둘 다 자기 상자 안에 가두는지 본다.
    body:
      '<p>본문</p><p><span style="text-decoration: underline 100vmax">넘침</span></p>' +
      '<p><svg width="1" height="1" overflow="visible">' +
      '<rect x="-5000" y="-5000" width="10000" height="10000"/></svg></p>',
  },
];

type Row = any; // 사유: ra-core 메서드는 호출자가 고르는 RecordType 제네릭으로 돌려준다
// 화면이 쓰지 않는 메서드는 조용히 비지 않고 호출되면 실패한다.
const unsupported = async (): Promise<never> => {
  throw new Error("고정 화면의 dataProvider가 지원하지 않는 메서드다");
};
const dataProvider: DataProvider = {
  getList: async () => ({ data: records as Row[], total: records.length }),
  getOne: async (_resource, { id }) => ({
    data: records.find((record) => record.id === id)! as Row,
  }),
  getMany: async (_resource, { ids }) => ({
    data: records.filter((record) => ids.includes(record.id)) as Row[],
  }),
  getManyReference: unsupported,
  create: unsupported,
  update: async (_resource, { id, data }) => {
    const index = records.findIndex((record) => record.id === id);
    records[index] = { ...records[index]!, ...data };
    return { data: records[index]! as Row };
  },
  updateMany: unsupported,
  delete: unsupported,
  deleteMany: unsupported,
};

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

// Show의 Card는 자기 밖을 자르므로 Card 없이 그린다. 넘침을 막는 것은 RichTextField뿐이다.
const WidgetShow = () => (
  <ShowBase>
    <RichTextField source="body" />
  </ShowBase>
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
