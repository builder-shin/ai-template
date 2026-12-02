# nextjs-admin shadcn-admin 모양 개편 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `templates/nextjs-admin`의 공통 화면층을 shadcn-admin(https://shadcn-admin.netlify.app)의 모양과 사용 흐름으로 바꾼다. Astryx만 쓰고, react-admin 부품 이름·props는 유지한다.

**Architecture:** 색·글꼴·모서리는 새 Astryx 테마로 바꾼다. 배치와 사용성은 `src/admin`의 기본 부품(Layout·Sidebar·Menu·AppBar·Title·FilterForm·Pagination·DataTable·폼 틀·로그인)을 고쳐 기본값으로 바꾼다. react-admin에 없는 것(사이드바 사용자 카드, ⌘K 명령 검색, 행 `⋯` 메뉴)은 새 부품으로 더한다. react-admin과 달라진 기본 동작은 `docs/architecture.md`의 "MUI와 다른 점"에 기록한다.

**Tech Stack:** Next 16.3.8, React 19.3, ra-core 5.15.7, Astryx 0.7.17(`@astryxdesign/core`, CLI `pnpm exec astryx`), Vitest + Testing Library, Playwright E2E.

**Spec:** `docs/superpowers/specs/2026-12-02-nextjs-admin-shadcn-look-design.md`

## Global Constraints

- 모든 경로는 `templates/nextjs-admin/` 기준이다. 저장소의 다른 폴더를 참조하지 않는다.
- 화면(`src/resources/**`)은 `@/admin`만 가져온다. 새 부품은 `src/admin/index.ts`에서 내보낸다.
- `src/admin/**`·`src/resources/**`에 원시 `<div>`·`<span>`·`<section>`, `style`, 가져온 CSS, 하드코딩 색·px를 쓰지 않는다. Astryx props와 토큰(`var(--color-*|--spacing-*|--radius-*)`)만 쓴다. 꼭 필요한 배치 CSS만 `src/app/admin.css`에 토큰·em으로 둔다.
- 부품 모양(사이드바, 선택 항목, 표 테두리 등)은 테마 편집기(`set … --on <part>`)로 바꾼다. `:root` 덮어쓰기와 화면별 간격 조정은 하지 않는다.
- Astryx 부품을 쓰기 전에 `pnpm exec astryx component <Name>`으로 props를 확인한다.
- react-admin 5.15.7의 부품 이름·props를 바꾸거나 빼지 않는다. `src/admin/parity/parity.test.ts`가 계속 통과해야 한다. 새 부품 이름을 더하면 [아키텍처 1:1 목록](../../../templates/nextjs-admin/docs/architecture.md#11-목록) 규칙을 따른다.
- 새 문구는 `messages/ko.json`·`messages/en.json` 둘 다에 넣는다. 로딩 문구는 쓰지 않는다(스피너·스켈레톤만).
- 소스 400줄, 테스트 600줄을 넘기지 않는다.
- 계약·목·백엔드 API, web·Expo 템플릿은 바꾸지 않는다.
- 커밋은 저장소 규칙을 따른다: `<type>(admin): <한국어 요약>`, AI 표기 없음, hook 우회 없음.
- 각 작업이 끝날 때 `pnpm --dir templates/nextjs-admin check`가 통과해야 한다.

## Review Focus

- 좁은 화면(모바일 폭 375): 사이드바가 서랍으로 바뀌고, 페이지 머리 버튼과 필터 칩이 줄바꿈되며 가로 스크롤이 생기지 않는다. → Task 3, Task 10
- 권한이 적은 사용자: 볼 수 있는 리소스가 하나도 없는 메뉴 그룹은 그룹 제목까지 숨긴다. ⌘K에도 나오지 않는다. → Task 2, Task 4
- 총수를 모르는 목록(`total` 없음): 페이지 번호 없이 이전·다음만 나오고 오류가 나지 않는다. → Task 6
- 입력란에 포커스가 있을 때 `⌘K`/`Ctrl+K`: 명령 검색이 열리고, `Esc`로 닫으면 포커스가 원래 입력으로 돌아간다. → Task 4
- 필터 칩에서 값을 고른 뒤 다시 열기: 현재 값이 선택된 채로 보이고, 값을 지우면 칩이 빈 상태로 돌아가며 URL 필터에서도 빠진다. → Task 5

---

### Task 1: 새 테마

**Files:**
- Create: 테마 편집기가 만드는 테마 소스(편집기가 정하는 위치, 커밋한다)
- Modify: `src/astryx-themes.ts`(`astryx theme add`가 생성, 손으로 고치지 않음), `package.json`·`pnpm-lock.yaml`(테마 패키지가 필요하면), `docs/architecture.md`의 "테마" 절

**Interfaces:**
- Produces: `defaultThemeSlug`가 새 테마 이름(예: `slate`)인 `src/astryx-themes.ts`. 이후 작업의 캡처 비교 기준.

- [ ] **Step 1:** `pnpm exec astryx experimental theme editor new slate --like neutral`로 테마를 만든다. 이름은 바꿔도 되지만 이후 작업과 문서에서 같은 이름을 쓴다.
- [ ] **Step 2:** shadcn-admin 소스 `src/styles/theme.css`(`gh api repos/satnaing/shadcn-admin/contents/src/styles/theme.css`)의 라이트·다크 토큰과 데모 캡처를 보고 맞춘다. 시작값: `editor set slate neutral '#64748b'`, `editor set slate corners 8px`, `editor set slate font inter`. 다크 배경·테두리·사이드바·선택 항목은 `editor how "<원하는 것>"`이 알려 주는 `set` 줄로 맞춘다.
- [ ] **Step 3:** 변경마다 `pnpm exec astryx experimental theme editor show slate --png`로 라이트·다크 그림을 열어 본다. 그림을 보기 전에는 끝난 것이 아니다.
- [ ] **Step 4:** `pnpm exec astryx theme add slate`로 연결하고 기본 테마로 만든다. `neutral`을 두 번째 테마로 남길지는 구현자가 정하되, 남기면 문서에 적는다.
- [ ] **Step 5:** `docs/architecture.md` "테마" 절의 테마 이름과 만드는 법(편집기 명령)을 고친다.
- [ ] **Step 6:** `pnpm --dir templates/nextjs-admin check`와 `pnpm --dir templates/nextjs-admin build`. Expected: 둘 다 통과, `astryx doctor` 진단 통과.
- [ ] **Step 7:** 커밋 `feat(admin): shadcn 느낌의 slate 테마 추가`

### Task 2: 메뉴 그룹·아이콘과 사이드바 머리·사용자 카드

**Files:**
- Modify: `src/admin/layout/Menu.tsx`, `src/admin/layout/ResourceMenuItems.tsx`, `src/admin/layout/Sidebar.tsx`
- Create: `src/admin/layout/SidebarUserCard.tsx`, `src/admin/layout/menu-groups.test.tsx`
- Modify: `src/admin/index.ts`, `messages/ko.json`, `messages/en.json`

**Interfaces:**
- Produces: 리소스 메뉴 그룹 선언 `ResourceProps.options.group?: string`. 그룹 제목 번역 키는 `menu.groups.<group>`이다. 아이콘은 react-admin 그대로 `ResourceProps.icon`(ComponentType)이다.
- Produces: `SidebarUserCard(props: { className?: string }): JSX.Element | null`. 아바타, `identity.fullName`, 있으면 보조 줄(이메일 등)을 보이고, 누르면 `UserMenu`와 같은 항목(기본 `Logout`)이 열린다. 인증 provider가 없으면 그리지 않는다.
- Produces: `Sidebar`의 기본 `header`는 앱 아이콘 + `useDefaultTitle()` 번역 + 부제 `app.subtitle`이다. 기본 `footer`는 `SidebarUserCard`다. `SidebarProps`에 react-admin에 없는 prop은 더하지 않는다.

- [ ] **Step 1: 실패하는 시험 작성** (`menu-groups.test.tsx`, `scripts/test/admin-render.tsx`의 렌더 도우미 사용)
  - `groups resources by options.group in first-appearance order`: 리소스 `a(group x)`, `b(없음)`, `c(group y)`, `d(group x)` → 그룹 없는 `b`가 맨 위, 그다음 `menu.groups.x` 제목 아래 `a`·`d`, `menu.groups.y` 아래 `c`.
  - `hides a group whose items are all inaccessible`: `canAccess`가 `c`에 false → `menu.groups.y` 제목이 없다.
  - `custom Menu children render unchanged`: `<Menu><Menu.Item to="/x" primaryText="X" /></Menu>`는 그룹 없이 그대로 나온다.
  - `sidebar shows app title, subtitle and user card`: 머리에 앱 제목·`app.subtitle`, 아래에 신원 이름이 보이고, 카드를 누르면 로그아웃 메뉴 항목이 있다.
- [ ] **Step 2:** `pnpm --dir templates/nextjs-admin test src/admin/layout/menu-groups.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** `ResourceMenuItems`가 `options.group`으로 묶어 그룹마다 제목 있는 `SideNavSection`을 그리게 고친다(`pnpm exec astryx component SideNavHeading SideNavItem SideNavSection SideNavCollapseButton`으로 props 확인). `Sidebar`에 `SideNav`의 `header`·`footer`를 채운다. 접힌 상태에서는 아이콘만 보이게 한다.
- [ ] **Step 4:** 시험이 통과하고 기존 `Layout.test.tsx`·`layout-extras.test.tsx`·`examples.test.tsx`도 통과하는지 본다. 기대값이 바뀌는 예제 시험은 고치고 "MUI와 다른 점"에 남길 항목을 메모해 둔다(Task 9에서 기록).
- [ ] **Step 5:** 커밋 `feat(admin): 메뉴 그룹·아이콘과 사이드바 사용자 카드 추가`

### Task 3: 위쪽 바와 페이지 머리

**Files:**
- Modify: `src/admin/layout/Layout.tsx`, `src/admin/layout/AppBar.tsx`, `src/admin/layout/TitlePortal.tsx`, `src/admin/layout/Title.tsx`, `src/admin/layout/PageTitleConfigurable.tsx`
- Create: `src/admin/layout/page-header.test.tsx`

**Interfaces:**
- Consumes: Task 2의 `Sidebar`.
- Produces: `Layout`이 본문 맨 위에 페이지 머리 영역을 두고 그 안에 `<TitlePortal />`(`#react-admin-title`)을 그린다. `TitlePortal`은 큰 제목 단계(`Heading` level은 구현자가 페이지 제목에 맞게, 기본 1~2)다.
- Produces: `Title`이 리소스 문맥(`useResourceContext`)이 있고 번역 키 `resources.<이름>.description`이 있으면 제목 아래 설명 한 줄을 함께 그린다(없는 키는 아무것도 그리지 않는다. `translate(key, { _: "" })`로 판정).
- Produces: `AppBar` 기본 `heading`은 `SidebarToggleButton` + 검색 버튼 자리(Task 4가 채움)다. `AppBar`에 children을 주면 지금처럼 그 children을 위쪽 바에 그린다.

- [ ] **Step 1: 실패하는 시험 작성** (`page-header.test.tsx`)
  - `list title renders in the page header, not the top bar`: 목록 화면의 제목이 `banner`(TopNav) 밖, 본문의 `heading`으로 보인다.
  - `title on a custom route still renders`: `<CustomRoutes>` 안 `<Title title="X" />`가 페이지 머리에 보인다.
  - `description renders only when the key exists`: `resources.posts.description`이 있으면 설명이 보이고, 없는 리소스는 설명 요소가 없다.
  - `AppBar children still render in the top bar`: `<AppBar><Text>Custom</Text></AppBar>`가 `banner` 안에 있다.
  - `PageTitleConfigurable editing still works`: 기존 `layout-extras.test.tsx`의 제목 편집 시험이 새 자리에서 통과한다.
- [ ] **Step 2:** 시험 실행, FAIL 확인.
- [ ] **Step 3:** 구현. 목록·편집 화면의 `actions`는 새 자리를 만들지 않는다. 제목 바로 아래 줄 오른쪽에 붙어 보이도록 `ListView`·`ListToolbar`·`TopToolbar` 배치를 맞춘다(스펙 결정).
- [ ] **Step 4:** 시험과 `pnpm --dir templates/nextjs-admin test` 전체 실행. 375px 폭에서 페이지 머리 버튼이 줄바꿈되는지 개발 서버에서 눈으로 확인한다.
- [ ] **Step 5:** 커밋 `feat(admin): 페이지 제목을 본문 머리로 옮기고 위쪽 바 정리`

### Task 4: ⌘K 명령 검색

**Files:**
- Create: `src/admin/layout/CommandMenu.tsx`, `src/admin/layout/useCommandItems.ts`, `src/admin/layout/command-menu.test.tsx`
- Modify: `src/admin/layout/AppBar.tsx`, `src/admin/index.ts`, `messages/ko.json`, `messages/en.json`

**Interfaces:**
- Consumes: Task 2의 `options.group`·`menu.groups.<group>`, 기존 `useKeyboardShortcut`, `ToggleThemeButton`·`LocalesMenuButton`이 쓰는 store·locale hook, `useLogout`.
- Produces: `CommandMenu(props: { className?: string }): JSX.Element`. 위쪽 바의 검색 버튼(라벨 `app.command.search`, 단축키 표시 `⌘K`/`Ctrl K`)과 Astryx `CommandPalette`를 함께 그린다.
- Produces: `useCommandItems(): CommandItem[]`. 항목 종류는 리소스 목록 이동, 만들기 화면 이동, 테마 전환, 언어 전환(로케일이 둘 이상일 때), 로그아웃. 그룹은 사이드바 그룹 제목을 따르고, 리소스가 아닌 명령은 `app.command.groups.general` 그룹이다.

- [ ] **Step 1: 실패하는 시험 작성** (`command-menu.test.tsx`)
  - `opens with Ctrl+K and Meta+K`, `opens from the top bar search button`.
  - `opens while a text input has focus and restores focus on Escape`(Review Focus).
  - `lists only resources the user can list`: `canAccess(list)`가 false인 리소스는 없다. 그런 리소스만 있는 그룹은 제목도 없다.
  - `create items only when canAccess(create) and the resource has create`.
  - `selecting a resource navigates to its list`, `selecting logout calls the auth provider logout`.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현. `pnpm exec astryx component CommandPalette`와 블록 예제 `pnpm exec astryx template CommandPaletteAutoGrouped`를 먼저 읽는다.
- [ ] **Step 4:** 시험 통과, 키보드만으로 열고 이동하고 닫는지 개발 서버에서 확인.
- [ ] **Step 5:** 커밋 `feat(admin): ⌘K 명령 검색 추가`

### Task 5: 필터 칩 도구 줄

**Files:**
- Modify: `src/admin/list/filter/FilterForm.tsx`, `src/admin/list/filter/FilterButton.tsx`, `src/admin/list/ListToolbar.tsx`
- Create: `src/admin/list/filter/FilterChip.tsx`, `src/admin/list/filter/filter-chips.test.tsx`
- Modify: `e2e/posts.spec.ts`, `e2e/audit-logs.spec.ts`(그리고 `ra.action.add_filter`를 쓰는 다른 E2E)

**Interfaces:**
- Produces: `FilterChip(props: { input: ReactElement; className?: string }): JSX.Element`. 점선 버튼에 입력 라벨과 현재 값 요약을 보이고, 누르면 Astryx 팝오버 안에 원래 입력 요소를 그린다. 값을 지우는 버튼이 있다.
- 동작(스펙 결정): `alwaysOn` 필터는 도구 줄에 바로 그린다. 나머지 필터는 하나에 칩 하나다. 그래서 감사 로그 기간은 시작·끝 칩 두 개다. 저장한 질의는 계속 쓸 수 있어야 하며, 위치는 구현자가 정해 시험으로 고정한다.

- [ ] **Step 1: 실패하는 시험 작성** (`filter-chips.test.tsx`)
  - `alwaysOn filters render inline, others as chips`.
  - `choosing a value in the chip popover sets the list filter`(`SelectInput`).
  - `ReferenceInput chip searches remote options`(목 dataProvider의 getList 호출 확인).
  - `reopening a chip shows the current value; clearing removes it from filterValues`(Review Focus).
  - `saved queries remain reachable`.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현. 열 보기 `ColumnsButton`은 도구 줄 오른쪽에 둔다.
- [ ] **Step 4:** 단위 시험 통과. E2E의 `ra.action.add_filter` 흐름을 칩 흐름으로 바꾼다(동작은 같게).
- [ ] **Step 5:** 커밋 `feat(admin): 필터를 칩 도구 줄로 바꿈`

### Task 6: 표 상자·페이지 이동·일괄 작업 줄

**Files:**
- Modify: `src/admin/list/DataTable.tsx`(또는 `datatable/` 하위), `src/admin/list/Pagination.tsx`, `src/admin/list/PaginationActions.tsx`, `src/admin/list/datatable/BulkActionsToolbar.tsx`
- Test: `src/admin/list/DataTable.test.tsx`, `src/admin/list/List.test.tsx`, 새 `src/admin/list/pagination-layout.test.tsx`
- Modify: `e2e/posts.spec.ts:40`(`page_range_info` 기대값), `messages/ko.json`, `messages/en.json`

**Interfaces:**
- Produces: `Pagination` 배치: 왼쪽 페이지당 행 수, 오른쪽 "n / m 페이지" 문구(새 키 `app.navigation.page_of`, `%{page}`·`%{pages}`)와 처음·이전·번호·다음·끝 버튼. props는 그대로다.
- Produces: 표는 둥근 테두리 상자 안에 그린다(테마의 `--on <part>` 설정 또는 Astryx 컨테이너 props). 상태 값 표시용 부품은 Task 9가 고른다.

- [ ] **Step 1: 실패하는 시험 작성** (`pagination-layout.test.tsx`)
  - `shows page n of m and numbered page buttons when total is known`: total 47, perPage 10, page 2 → `2 / 5` 문구, 1·2·3·…·5 버튼, 현재 쪽 `aria-current="page"`.
  - `first and last buttons jump to the edges`.
  - `falls back to previous/next when total is unknown`(Review Focus): `total` 없음, `hasNextPage` true → 번호 버튼 없음, 다음 버튼 있음, 오류 없음.
  - `bulk actions bar appears when rows are selected and shows the count`.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** 시험 통과, E2E 기대값 수정.
- [ ] **Step 5:** 커밋 `feat(admin): 표 상자와 번호형 페이지 이동 적용`

### Task 7: 행 `⋯` 메뉴

**Files:**
- Create: `src/admin/list/RowActions.tsx`, `src/admin/list/row-actions.test.tsx`
- Modify: `src/admin/index.ts`, `src/admin/parity/` 규칙에 따른 새 이름 기록, `messages/ko.json`, `messages/en.json`

**Interfaces:**
- Produces: `RowActions(props: { className?: string; actions?: ("show" | "edit" | "delete")[] }): JSX.Element | null`. 레코드 문맥 안(`DataTable.Col`의 children)에서 쓴다. 기본 `actions`는 리소스에 있는 화면과 `canAccess`가 허락하는 것만이다. 삭제는 기존 `DeleteButton`과 같은 확인·실행 동작을 쓴다(`mutationMode` 포함). 줄 클릭 이동(`rowClick`)과 겹치지 않게 메뉴 클릭은 전파를 막는다.

- [ ] **Step 1: 실패하는 시험 작성**: `shows only permitted actions`, `edit navigates to the edit page`, `delete asks for confirmation then deletes`, `opening the menu does not trigger rowClick`, `renders nothing when no action is permitted`.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현. **Step 4:** 통과 확인.
- [ ] **Step 5:** 커밋 `feat(admin): 행 동작 메뉴 RowActions 추가`

### Task 8: 편집·만들기·보기 틀과 로그인

**Files:**
- Modify: `src/admin/detail/` 의 Edit·Create·Show 뷰 부품, `src/admin/form/SimpleForm.tsx`·`TabbedForm`의 바깥 틀, `src/admin/auth/Login.tsx`·`AuthLayout.tsx`·`LoginForm.tsx`
- Test: 기존 `src/admin/detail/*`·`src/admin/auth/*` 시험과 새 `src/admin/detail/view-frame.test.tsx`

**Interfaces:**
- Produces: Edit·Create·Show 본문을 테두리 상자에 넣고, 폼 입력 너비를 읽기 좋은 폭으로 제한하며, 저장·삭제 줄을 폼 아래에 맞춘다. props는 그대로다.
- Produces: 로그인 화면은 가운데 카드(앱 아이콘·`app.title`·설명 `app.login.description`·입력란)다. 인증 흐름(OAuth 버튼, 오류, 콜백)은 바꾸지 않는다.

- [ ] **Step 1: 실패하는 시험 작성**: `edit view renders its form inside a bordered container with save toolbar below`, `login card shows app title and description`, 기존 `LoginForm.test.tsx` 통과 유지.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현. **Step 4:** 통과, `e2e/auth.spec.ts` 흐름이 그대로인지 확인.
- [ ] **Step 5:** 커밋 `feat(admin): 편집·상세 틀과 로그인 화면 다듬기`

### Task 9: 리소스·생성기·문서

**Files:**
- Modify: `src/resources/{posts,users,roles,permissions,files,audit-logs}/index.tsx`와 각 `*List.tsx`(아이콘, `options.group`, `RowActions` 열, 상태 표시)
- Modify: `messages/ko.json`, `messages/en.json`(`menu.groups.content|users|system`, `resources.<이름>.description`, `app.subtitle`)
- Modify: `scripts/gen-resource.ts`, `scripts/gen-resource.test.ts`
- Modify: `docs/architecture.md`("MUI와 다른 점"에 새 절 `### shadcn 모양 기본값(2026-12)`), `AGENTS.md`, `docs/recipes/add-resource.md`, `docs/recipes/add-component.md`

**Interfaces:**
- Consumes: Task 2 `options.group`, Task 3 설명 키, Task 7 `RowActions`.
- 그룹(스펙 제안): 콘텐츠 `content`(글·파일), 사용자 관리 `users`(사용자·역할·권한), 시스템 `system`(감사 로그).
- 아이콘은 Astryx 아이콘 세트에서 고른다. 화면이 Astryx를 직접 가져오지 않도록 `@/admin`이 아이콘을 내보내거나 아이콘 부품을 감싼다(규칙상 화면은 `@/admin`만).

- [ ] **Step 1: 실패하는 시험 작성** (`scripts/gen-resource.test.ts`): `generated resource has an icon, options.group and a description message`, `generated list includes a RowActions column`.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 리소스·생성기·문구 구현. 상태 값은 Astryx 규칙("Badge = counts only")에 맞는 부품(`Token`·`StatusDot` 등)을 `pnpm exec astryx component`로 확인해 고른다.
- [ ] **Step 4:** `docs/architecture.md`에 Task 2~8에서 달라진 기본 동작을 모두 적는다: 제목 자리, 설명 줄, 메뉴 그룹, 사이드바 머리·사용자 카드, 필터 칩(“필터 추가” 대신), 번호형 페이지 이동, 표 상자, 폼·상세 틀, 로그인 카드, 새 부품 `SidebarUserCard`·`CommandMenu`·`RowActions`. `AGENTS.md`·레시피에 아이콘·그룹·설명 선언과 테마 이름을 반영한다.
- [ ] **Step 5:** `pnpm --dir templates/nextjs-admin check` 통과.
- [ ] **Step 6:** 커밋 `feat(admin): 리소스 아이콘·그룹·설명과 생성기 반영`

### Task 10: 전체 확인

- [ ] **Step 1:** 루트 `pnpm check`. Expected: 한 줄 성공.
- [ ] **Step 2:** `pnpm --dir templates/nextjs-admin build`, 이어서 `pnpm --dir templates/nextjs-admin test:e2e`. Expected: E2E 26개 통과. 시작한 서버는 모두 끈다.
- [ ] **Step 3:** 개발 서버(`.env.example` 값을 환경 변수로)로 띄우고 ego-browser로 캡처한다: 글 목록·편집·보기, 사용자 목록, 감사 로그(기간 칩), 로그인, ⌘K 열린 화면 — 라이트·다크, 사이드바 접힘, 375px 폭. shadcn-admin 캡처와 나란히 비교해 어긋난 곳을 고친다.
- [ ] **Step 4:** 권한이 적은 사용자를 확인한다(Review Focus). `member` 역할은 admin 로그인 권한이 없으므로, admin 화면에서 "admin 로그인 + 글 쓰기" 권한만 가진 역할을 만들어 새 사용자에게 주고 그 사용자로 로그인한다. 사용자 관리·시스템 그룹이 제목까지 숨고 ⌘K에도 없는지 본다. 목 서버 데이터라 서버를 끄면 사라진다.
- [ ] **Step 5:** 고친 것이 있으면 커밋 `fix(admin): 캡처 비교로 찾은 모양 차이 수정`. 서버를 끄고 브라우저 공간을 닫는다.
- [ ] **Step 6:** push 뒤 PR CI에서 `admin`·`create-combo`·`create-combo-nestjs`·`create-standalone`이 통과하는지 확인한다(조합 생성이 이 템플릿을 그대로 복사한다).
