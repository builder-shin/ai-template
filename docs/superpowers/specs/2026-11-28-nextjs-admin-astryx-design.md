# Next.js admin 재구축 설계 (ra-core + Astryx)

- 작성일: 2026-11-28
- 상태: 승인됨(2026-11-28)
- 상위 문서: [기반 설계](2026-09-26-ai-template-foundation-design.md), [create CLI 설계](2026-10-03-create-cli-design.md)
- 이전 설계: [Next.js admin 설계(2026-10-08)](2026-10-08-nextjs-admin-design.md). 그 admin은 브랜치 `chore/remove-admin-template`에서 연결 코드와 함께 지웠다. 이 문서는 그 자리를 새로 채운다.

## 1. 의도와 이유

사용자가 예전 admin을 지운 이유는 두 가지다: **디자인이 예쁘지 않았고, 기능이 적었다.**

새 admin은 이 템플릿으로 프로젝트를 만든 개발자(와 AI 에이전트)가 자기 리소스의 관리 화면을 빠르게 짜는 도구다. react-admin처럼 **기능이 들어 있는 부품**(정렬·필터·페이지가 붙은 표, 참조 필드, 자동완성 입력, 되돌릴 수 있는 삭제 등)을 조합해 화면을 만든다. 보기 좋은 디자인은 Astryx 디자인 시스템이 맡는다. 플랫폼에 이미 있는 리소스(글·사용자·역할·권한·감사 로그)는 그 부품으로 만든 실제 관리 기능이자 따라 할 예시다.

## 2. 목표, 비목표, 안티목표

### 2.1 목표 (사용자 결정)

- Next.js 기반 admin 템플릿.
- 디자인 시스템은 Astryx(`@astryxdesign/core`, React 19+).
- react-admin 공식 문서(`docs/Reference.md`)의 컴포넌트를 1:1로 복제한다.
- FastAPI·NestJS 백엔드 템플릿을 백엔드로 쓸 수 있다.

### 2.2 목표 (제안 — 사용자가 고칠 수 있음)

- 1:1 범위는 react-admin의 **오픈소스(MIT) 공개 컴포넌트 전부와 훅**이다(사용자 결정 2026-11-28). 목록은 §6.1이 정한다.
- admin 화면에 필요한데 계약에 없는 API는 계약과 FastAPI·NestJS·목에 더한다(사용자 결정 2026-11-28, §6.4).
- 목 서버(`contract/mock`)도 백엔드로 쓴다. 단독 admin의 개발 백엔드와 기본 E2E 대상이다(web과 같은 규칙).
- create CLI의 단독 `--template nextjs-admin`과 조합 `--admin`을 되살린다. 조합은 `--api fastapi|nestjs`와 `--web`·`--mobile`과 함께 쓸 수 있다.

### 2.3 비목표

- react-admin **Enterprise Edition** 컴포넌트 53개와 훅 20개(유료·비공개 소스). 이번 범위에서 뺀다(내 판단, 사용자가 답하지 않음). 나중에 넣는다면 문서만 보고 새로 만든다.
- admin의 소셜 로그인·가입·이메일 인증·비밀번호 재설정(예전 설계 AD6과 같다. web의 몫).
- 대시보드 통계와 일괄 처리 엔드포인트. 일괄 작업은 §7.4의 지름길로 처리한다.
- web 템플릿의 UI를 Astryx로 바꾸는 일.

### 2.4 안티목표 (기술적으로 돌아가도 실패인 것)

- react-admin과 이름·props·동작이 어긋나 react-admin 문서와 예제를 그대로 쓸 수 없다. 이 템플릿의 가치는 "react-admin을 아는 사람과 AI가 그대로 쓴다"에 있다.
- 화면이 Astryx 컴포넌트·토큰 대신 원시 `<div>`/`<span>`, 직접 쓴 CSS, 하드코딩한 색·px로 짜여 있다(Astryx 지침). 디자인이 예전처럼 밋밋해진다.
- 백엔드 토큰이나 세션 쿠키가 브라우저 JavaScript에서 읽힌다.
- 한 백엔드에서만 동작한다.

## 3. 제약

- 템플릿은 그대로 복사하면 동작하는 독립 프로젝트이며 저장소의 다른 폴더를 참조하지 않는다. 공유 자산은 사본으로 들어간다(`AGENTS.md`).
- `docs/harness/standard.md`(지침 파일, 명령 어휘, hook, 레시피, 골든 모듈, 생성기, CI)를 지킨다. 루트 `pnpm check`가 검사한다.
- 계약은 `contract/typespec/src/`가 원본이다. 생성물은 직접 고치지 않는다.
- 플랫폼 계약(JSON:API, `contract/openapi.yaml`)을 FastAPI·NestJS·목이 같이 구현한다. admin이 쓰는 API는 이미 있다: `posts`, `users`, `roles`, `permissions`, `audit-logs`, `files`, `sessions`, `me`, `realtime-tickets`.
- 지금 계약의 목록 API는 `page[number]`·`page[size]`·`sort`·`filter[...]`(`q`, `status`, `role`, `author`, `actor`, `action`, `target...`, `created...`)를 받고 `meta`에 `total`·`totalPages`를 준다. **`filter[id]`(여러 ID 조회)와 일괄 처리 API는 없다.** 메서드도 빠진 곳이 있다: `files`는 목록이 없고(POST와 `{id}`의 GET·PATCH·DELETE만), 조회는 소유자와 참조 리소스를 읽을 수 있는 사람만 한다. `permissions`는 목록만 있고 단건 조회가 없다. `users`는 목록·조회·수정만 있고 생성·삭제가 없다.
- 권한 코드: `admin:access`, `posts:all|create|manage`, `roles:read|manage`, `users:read|manage`, `audit-logs:read`.
- web(`templates/nextjs`)은 React 19.3, Next 16.3, Tailwind + shadcn을 쓴다. 공통 코드 원본 `shared/nextjs/`가 overlay로 web에 복사된다(현재 대상은 web 하나). 그 안의 `src/components/ui`는 shadcn이다.
- 조합 생성은 프론트 잠금 파일을 합치므로 web과 admin의 **공통 의존성 버전이 같아야 한다**(예전 `verifyFrontendDependencies`가 강제했다. 재구축 때 되살린다).
- Docker가 필요한 확인은 PR CI에서만 한다. 개발 compose 프로젝트(`fastapi`, `joon`, `nestjs`)는 건드리지 않는다.
- 이 PC에는 Astryx CLI 0.7.17이 전역으로 설치돼 있다. Astryx Core 0.7.17은 컴포넌트 174개를 낸다(Table·TableSelectionToolbar·Pagination·Typeahead·MultiSelector·DateInput·DateTimeInput·TimeInput·DateRangeInput·FileInput·NumberInput·TextArea·Switch·CheckboxList·RadioList·Dialog·AlertDialog·Toast·Tab·SideNav·TopNav·AppShell·Badge·Token·Breadcrumbs·EmptyState·Skeleton·Markdown·Thumbnail·PowerSearch 등). **리치 텍스트 편집기는 없다.** Core 0.7.17은 `@stylexjs/stylex` ^0.19를 peer dependency로 요구한다.

## 4. 접근

| | 방법 | 장점 | 단점 |
| --- | --- | --- | --- |
| **A (선택)** | react-admin의 headless 로직 `ra-core`(MIT)를 의존성으로 쓰고, MUI 화면층(`ra-ui-materialui`) 자리에 Astryx 화면층을 직접 만든다 | 로직이 원본이라 동작이 1:1. 우리가 짜는 것은 화면 컴포넌트. react-admin 문서·예제·AI 지식을 그대로 쓴다 | admin 화면이 Next 안의 클라이언트 SPA(react-router, react-query)가 된다. 레포의 "Server Component가 읽고 Server Action이 쓰는 BFF" 규칙에서 벗어나 web과 구조가 다르다 |
| B | App Router(Server Component·Server Action)로 이름·props만 react-admin을 따라 전부 직접 짠다 | 레포 규칙에 맞는다 | ra-core 로직(낙관적·되돌릴 수 있는 변경, 목록 상태 저장 등)까지 다시 만들어 작업량이 몇 배. 원본과 어긋날 위험 |
| C | marmelab의 shadcn-admin-kit(ra-core + shadcn)을 가져와 Astryx로 바꾼다 | 출발이 빠르다 | 컴포넌트가 react-admin보다 적어 1:1이 아니다. shadcn 구조를 걷어내는 일이 따로 든다 |

사용자가 **A**를 골랐다(2026-11-28). 이유: 1:1 복제가 목표이고, ra-core를 쓰면 로직 1:1이 저절로 보장되며 작성할 코드가 가장 적다.

## 5. 결정 기록

`사용자`는 사용자가 정한 것, `제안`은 이 문서가 정한 것(사용자가 고칠 수 있음)이다.

| # | 주제 | 결정 | 출처 |
| --- | --- | --- | --- |
| R1 | 프레임워크 | Next.js(web과 같은 버전) | 사용자 |
| R2 | 디자인 시스템 | Astryx. 화면은 Astryx 컴포넌트와 토큰으로만 짠다 | 사용자 |
| R3 | 범위 | react-admin 컴포넌트를 1:1 복제 | 사용자 |
| R4 | 접근 | A: `ra-core` + Astryx 화면층 | 사용자 |
| R5 | 백엔드 | FastAPI·NestJS를 백엔드로 쓴다 | 사용자 |
| R6 | 1:1 범위 | 오픈소스 공개 컴포넌트 전부·훅. Enterprise 제외 | 사용자(공개 전부), 제안(Enterprise 제외) |
| R15 | 계약 확장 | admin에 필요한 API를 계약·FastAPI·NestJS·목에 더한다(§6.4) | 사용자 |
| R16 | 글 본문 | posts 본문은 지금처럼 마크다운이다. admin의 글 폼은 여러 줄 `TextInput`으로 편집한다. `RichTextInput`(HTML)은 부품으로 만들되 posts에는 쓰지 않는다 | 제안 |
| R7 | 템플릿 이름 | `templates/nextjs-admin`. create CLI 이름·포트를 예전과 같게 둔다 | 제안 |
| R8 | 포트 | 예전과 같다: dev 3001, 단독 목 4011, E2E 3101·목 4111, 전용 E2E 스택 API 18101·S3 28434·Mailpit 28126 | 제안 |
| R9 | 세션 | 백엔드 토큰은 Next 서버의 암호화 httpOnly 쿠키(`admin-session`, 운영은 `__Host-`)에만 둔다. 브라우저는 토큰을 보지 못한다 | 제안 |
| R10 | 데이터 경로 | 브라우저의 dataProvider는 같은 출처의 Next 프록시 라우트로만 요청하고, 프록시가 쿠키의 토큰을 붙여 백엔드로 보낸다(§7.2) | 제안 |
| R11 | 로그인 | 비밀번호 로그인만(`POST /api/v1/sessions`). 로그인 직후 `admin:access`가 없으면 세션을 끝낸다 | 제안(예전 AD6·AD7 유지) |
| R12 | 공통 코드 | UI와 무관한 공유 원본(API·세션·환경·i18n 기반 등)은 web과 공유한다. shadcn UI는 admin에 들어가지 않는다(§7.7) | 제안 |
| R13 | 리치 텍스트 | `RichTextInput`·`RichTextField`는 react-admin과 같이 Tiptap을 쓰고 Astryx 토큰으로 꾸민다 | 제안 |
| R14 | 로케일 | ko/en. 기본 ko | 제안 |

## 6. 범위

### 6.1 1:1 대상 목록

대상은 react-admin 저장소(`marmelab/react-admin`)의 두 목록을 합친 것이다.

1. `docs/Reference.md`에서 Enterprise 아이콘이 없는 컴포넌트·훅.
2. 화면 패키지 `ra-ui-materialui`가 공개로 내보내는 컴포넌트·훅 전부. 색인에 없지만 문서 예제가 쓰는 것(`TopToolbar`, `ExportButton`, `RefreshButton`, `PrevNextButtons`, `Loading`, `ListActions` 등)이 여기서 들어온다. MUI 테마 객체를 만드는 도구처럼 MUI에만 의미가 있는 것은 빼고, 뺀 이름과 이유를 목록에 함께 적는다.

구현을 시작할 때 고정할 react-admin 버전(ra-core와 같은 버전, 이 문서 작성 시 5.15.7)의 두 파일(`docs/Reference.md`, `packages/ra-ui-materialui/src/index.ts`와 그 하위 export)을 기준으로 삼는다. 합친 목록을 템플릿 안에 기록한다(§9.3 검사가 읽는다). 아래는 1번 목록이다.

컴포넌트 131개 (2026-11-28 기준 목록. 색인에서 링크 없이 적힌 `Tab`을 포함한다):

`Admin` `AppBar` `ArrayField` `ArrayInput` `Authenticated` `AutocompleteArrayInput` `AutocompleteInput` `BooleanField` `BooleanInput` `BulkDeleteButton` `BulkExportButton` `BulkUpdateButton` `CanAccess` `CheckboxGroupInput` `CheckForApplicationUpdate` `ChipField` `CloneButton` `Confirm` `Count` `Create` `CreateButton` `CustomRoutes` `DashboardMenuItem` `Datagrid` `DataTable` `DataTableBody` `DataTableRow` `DataTableHead` `DateField` `DateInput` `DateTimeInput` `DeleteButton` `Edit` `EditGuesser` `EditButton` `EmailField` `Empty` `FileField` `FileInput` `Filter` `FilterButton` `FilterForm` `FilterList` `FilterListItem` `FilterListSection` `FilterLiveForm` `FilterLiveSearch` `FilterValue` `Form` `FormDataConsumer` `FormTab` `FunctionField` `InfiniteList` `InfinitePagination` `ImageField` `ImageInput` `ImageInputPreview` `InPlaceEditor` `InspectorButton` `Labeled` `Layout` `List` `ListBase` `ListButton` `ListGuesser` `LocalesMenuButton` `Login` `LoginForm` `LoginWithEmail` `Logout` `Menu` `Notification` `NullableBooleanInput` `NumberField` `NumberInput` `Pagination` `PasswordInput` `RadioButtonGroupInput` `RecordField` `RecordRepresentation` `RecordsIterator` `ReferenceArrayField` `ReferenceArrayInput` `ReferenceField` `ReferenceInput` `ReferenceManyCount` `ReferenceManyField` `ReferenceOneField` `Resource` `RichTextField` `RichTextInput` `SaveButton` `SavedQueriesList` `SearchInput` `SelectAllButton` `SelectArrayInput` `SelectColumnsButton` `SelectField` `SelectInput` `Show` `ShowGuesser` `ShowButton` `Sidebar` `SimpleForm` `SimpleFormIterator` `SimpleList` `SimpleShowLayout` `SingleFieldList` `SortButton` `Tab` `TabbedForm` `TabbedShowLayout` `TextArrayField` `TextArrayInput` `TextField` `TextInput` `TimeInput` `Title` `TitlePortal` `ToggleThemeButton` `TranslatableFields` `TranslatableInputs` `Translate` `Toolbar` `UpdateButton` `UrlField` `UserMenu` `WithListContext` `WithPermissions` `WithRecord` `WrapperField`

`FilterValue`는 색인에 Enterprise 아이콘이 없지만 자기 문서가 Enterprise(`@react-admin/ra-form-layout`) 컴포넌트라고 밝혀 §2.3에 따라 뺀다. 템플릿 목록에는 `excluded`에 이유와 함께 있고 컴포넌트는 130개다.

훅 60개는 같은 파일의 Hooks 절에서 Enterprise가 아닌 항목이다. 대부분은 `ra-core`가 그대로 내므로 다시 내보내기만 한다. `ra-ui-materialui`에만 있는 훅(예: 사이드바·테마 상태)은 Astryx 화면층이 같은 이름·시그니처로 구현한다.

### 6.2 "1:1"의 뜻

- **같다:** 컴포넌트·훅 이름, 내보내는 이름, props 이름과 의미, 기본값, 자식 조합 방식, 동작(정렬·필터·페이지·선택·되돌릴 수 있는 변경·알림·권한·i18n 키). react-admin 문서의 예제 코드가 import 경로만 바꿔 그대로 돈다.
- **다르다:** 겉모습(Astryx), 그리고 MUI 전용 props(`sx`, MUI 테마 객체, MUI 컴포넌트를 받는 props). `sx`는 받지 않고 `className`을 받는다. MUI 컴포넌트를 넘기는 자리는 Astryx 컴포넌트나 일반 React 노드를 받는다. 이런 차이는 컴포넌트마다 "MUI와 다른 점"으로 문서에 적는다.
- import 경로: 템플릿 안의 한 진입점(예: `@/admin`)이 react-admin과 같은 이름을 모두 낸다.

### 6.3 플랫폼 리소스 화면

`posts`(골든), `users`, `roles`, `permissions`, `audit-logs`, `files`. 각 리소스는 List·Show(·Edit·Create는 계약이 쓰기를 허용할 때)를 위 부품으로 만든다. 메뉴와 버튼은 권한 코드로 보이고 숨긴다. 글은 예전 설계와 달리 admin에서도 작성·수정한다(제안 — "기능이 적었다"는 이유에 맞춘다).

### 6.4 계약 확장 (사용자 결정)

아래를 TypeSpec(`contract/typespec/src/`)에 더하고 `pnpm gen`으로 생성물을 만든다. 목·FastAPI·NestJS가 같이 구현하고, `contract/conformance/test/flows/`에 적합성 흐름을 더해 `pnpm conformance mock`과 CI `conformance-fastapi`·`conformance-nestjs`를 통과시킨다.

| 리소스 | 더할 것 | 이유 |
| --- | --- | --- |
| `files` | 관리자 목록 `GET /files`(페이지·정렬·필터), 관리자가 남의 파일을 조회하는 권한 코드(예: `files:read`) | List·Show 화면 |
| `permissions` | `GET /permissions/{id}` | Show, 역할의 `ReferenceArrayField` |
| `users` | `POST /users`(관리자 생성), `DELETE /users/{id}` | Create·Delete 화면 |
| admin이 참조하는 목록 | `filter[id]`(여러 ID) | `getMany`를 요청 한 번으로(제안. 빼면 §7.4의 병렬 `getOne` 지름길을 쓴다) |

권한 코드 이름, 사용자 생성 때의 초기 비밀번호·이메일 인증 처리, 마지막 관리자 삭제 방지 같은 규칙은 계획 단계에서 기존 `users`·`roles` 규칙(예: NestJS의 `last-admin` 테스트)에 맞춰 정한다.

## 7. 구조

### 7.1 앱 껍데기

- Next App Router의 catch-all 페이지 하나가 클라이언트 전용으로 `<Admin>`을 띄운다. 라우팅은 ra-core가 쓰는 react-router가 맡는다.
- 로그인 화면은 `<Login>`(react-admin과 같음)이다.
- 서버 쪽 Next 코드는 세션·프록시·헬스체크·Astryx CSS 로딩만 맡는다.

### 7.2 BFF 프록시

- 같은 출처의 Next Route Handler가 dataProvider·authProvider의 요청을 받는다. 예: `/bff/api/*` → `API_BASE_URL`의 `/api/v1/*`, `/bff/session`(로그인·로그아웃·현재 사용자).
- 프록시는 쿠키를 복호화해 `Authorization`을 붙이고, 만료가 가까우면 web과 같은 방식으로 갱신한다(공유 원본 `src/lib/session/refresh.ts` 재사용).
- 상태를 바꾸는 요청(POST·PATCH·DELETE)은 `Origin`이 앱 출처와 같을 때만 통과시킨다(CSRF).
- 프록시는 계약 경로만 통과시키는 허용 목록을 쓴다. 백엔드의 다른 경로를 노출하지 않는다.
- 파일 업로드의 presigned PUT과 실시간(socket.io)은 web과 같이 브라우저가 직접 연결한다(레포 규칙이 허용하는 두 예외).

### 7.3 authProvider

- `login`: 비밀번호로 세션 생성 → 쿠키 저장 → `/me`로 `admin:access` 확인, 없으면 세션 폐기 후 오류.
- `checkAuth`·`checkError`(401은 로그아웃, 403은 그대로), `logout`, `getIdentity`(`/me`).
- `canAccess`: `/me`의 권한 코드로 리소스·동작(`list`, `show`, `create`, `edit`, `delete`, 버튼별)을 판정한다. 리소스와 권한 코드의 대응은 리소스 선언에 둔다.
- 실시간 `me.updated`를 받으면 권한을 다시 읽는다(예전 AD7).

### 7.4 dataProvider (JSON:API)

| ra-core 메서드 | 계약 요청 |
| --- | --- |
| `getList` | `GET /<resource>?page[number]&page[size]&sort&filter[...]`, `total`은 `meta.total` |
| `getOne` | `GET /<resource>/{id}` |
| `getMany` | `GET /<resource>?filter[id]=...`(§6.4). 계약에 없는 리소스만 `getOne` 병렬 호출 |
| `getManyReference` | `getList` + 대상 필터(예: `filter[author]`) |
| `create` / `update` / `delete` | `POST` / `PATCH` / `DELETE` |
| `updateMany` / `deleteMany` | 일괄 API가 없어 한 건씩 부른다(같은 지름길) |

- JSON:API 문서(`data.attributes`, `relationships`)와 ra-core 레코드(`{ id, ...attributes }`)를 오간다. 관계는 `<field>Id` 형태로 펼친다(정확한 규칙은 빌더 몫).
- 에러는 계약의 에러 코드(`docs/conventions/error-codes.md`)를 ra-core 알림·필드 오류로 옮긴다.
- 정렬·필터 키는 계약에 있는 것만 보낸다. 리소스 선언이 허용 키를 정한다.

### 7.5 i18n

- ra-core i18nProvider(polyglot). 영어는 `ra-language-english`, 한국어는 같은 키로 직접 쓴다.
- 앱 고유 문구(리소스 이름·필드 라벨·계약 에러)는 ko/en 메시지 파일에 둔다. 빠진 키는 check가 잡는다.

### 7.6 Astryx

- 화면층은 Astryx 컴포넌트·토큰만 쓴다. 테마는 `@astryxdesign/theme-*` 하나를 기본으로 둔다(어느 것인지는 빌더 몫). 라이트·다크(`ToggleThemeButton`)를 지원한다.
- Astryx CLI(`@astryxdesign/cli`, Core와 같은 정확한 버전)를 devDependency로 두고 `astryx init`이 쓴 지침을 템플릿 `AGENTS.md`에 넣는다.
- Astryx에 대응 컴포넌트가 없는 것(리치 텍스트 편집기 등)만 외부 라이브러리를 쓴다.

### 7.7 web과의 공유

- web과 같은 버그·보안 수정이 빠지지 않도록 UI와 무관한 코드(`src/lib/api`, `src/lib/session`, `src/lib/env`, 공통 스크립트·hook 등)는 공유 원본에서 받는다.
- 지금의 `shared/nextjs` overlay는 원본 전체를 대상에 덮으므로 shadcn UI(`src/components/ui` 등)까지 admin에 들어간다. admin은 이것을 받지 않아야 한다. 공유 원본을 나누거나 대상별 제외를 두는 방법은 빌더 몫이다.
- web과 admin의 공통 의존성(react, next, zod 등) 버전은 같아야 하고 루트 check가 강제한다(예전 검사를 되살린다).

### 7.8 템플릿 안 배치 (제안, 세부는 빌더 몫)

| 경로 | 내용 |
| --- | --- |
| `src/admin/` | Astryx 화면층. react-admin과 같은 이름을 내는 진입점 하나 |
| `src/providers/` | dataProvider, authProvider, i18nProvider |
| `src/resources/<name>/` | 리소스별 List·Show·Edit·Create와 선언 |
| `src/app/` | Next 껍데기, BFF Route Handler |
| `contract/`, `docs/conventions/` | web과 같은 계약·목·규약 사본 |

## 8. 백엔드 연결

- 단독 admin: 개발 기본값은 목(4011). `API_BASE_URL`을 바꾸면 FastAPI·NestJS에 붙는다.
- E2E: 템플릿의 `pnpm test:e2e`는 목 대상이 기본이다. 루트 `pnpm admin-e2e <fastapi|nestjs>`가 전용 스택에서 같은 E2E를 돌린다(이번에 지운 실행기 설정·compose를 git 기록에서 되살려 고친다).
- create CLI: `--template nextjs-admin`, `--api fastapi|nestjs --admin [--web] [--mobile]`을 되살린다. 조합용 Dockerfile·CI 단계·포트 문서·잠금 파일 병합도 함께다.
- CI: 템플릿 check·build·이미지, admin E2E(FastAPI·NestJS), create-standalone·create-combo의 admin 경로.

## 9. 완료 기준과 검증

### 9.1 템플릿

- `pnpm --dir templates/nextjs-admin check`(포맷·린트·타입·단위 테스트·생성물 최신·메시지 키)와 `test:e2e`(목)가 통과한다.

### 9.2 저장소

- 루트 `pnpm check`가 통과한다. 공유 사본 일치, web·admin 공통 의존성 버전 검사를 포함한다.
- web의 check와 E2E가 그대로 통과한다.
- CI의 admin E2E(FastAPI·NestJS)와 create 작업이 통과한다.

### 9.3 1:1 검사

- 템플릿 안에 §6.1 목록(컴포넌트·훅 이름)을 기록하고, 테스트가 진입점이 그 이름을 모두 내는지 확인한다.
- 컴포넌트마다 react-admin 문서의 기본 예제를 옮긴 렌더 테스트를 하나 이상 둔다.

### 9.4 디자인

- Astryx `doctor --built .`가 통과한다.
- 화면 코드에 원시 `<div>`/`<span>`, 가져온 CSS, 하드코딩한 색·px가 없다(린트나 검사로 강제하는 방법은 빌더 몫).

## 10. 마일스톤 (제안)

0. **M0 계약 확장:** §6.4의 TypeSpec·생성물, 목·FastAPI·NestJS 구현, 적합성 흐름, 관련 CI.
1. **M1 뼈대:** 템플릿, BFF 프록시·세션, 세 provider, 레이아웃·로그인, posts 골든에 필요한 부품, 목 E2E, 템플릿 check. 공유 원본 정리(§7.7).
2. **M2 부품 완성:** 나머지 컴포넌트·훅으로 §6.1 목록 채우기, 1:1 검사, 나머지 리소스 화면, 생성기·레시피·skill.
3. **M3 연결:** `admin-e2e` FastAPI·NestJS, create CLI 단독·조합, CI, 문서, 공통 의존성 검사.

마일스톤마다 `docs/superpowers/plans/`에 계획을 쓴다.

## 11. 빌더 몫

- 각 컴포넌트의 Astryx 조합 방식과 MUI와 다른 점의 구체 내용.
- 기본 테마 선택, 레이아웃 세부(SideNav·TopNav 조합).
- JSON:API ↔ 레코드 변환의 세부 규칙, 리소스 선언 형식.
- 공유 원본을 나누는 방법(§7.7).
- 생성기(`gen:resource` 등) 입력·출력 형식과 레시피·skill 내용.
- 테스트 도구 구성(vitest·Testing Library·Playwright는 web과 같게).
- Astryx·StyleX를 Next 16에 붙이는 방식(Astryx는 빌드 플러그인 없이 미리 빌드한 CSS를 쓰는 경로를 문서화한다).
- 메시지 형식 차이: 공유 메시지는 ICU(`{x}`), ra-core는 polyglot(`%{x}`)이다.
- E2E 시나리오 구성.
