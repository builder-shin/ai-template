# admin M2: 부품 완성 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `templates/nextjs-admin`의 화면층을 react-admin 5.15.7 공개 이름 전부로 채운다. 범위는 다음과 같다.

- 설계 §6.1의 1:1 대상 중 M1이 만들지 않은 이름 194개(부록 B)
- 1:1 검사(§9.3): 고정한 이름 목록, 진입점 export 검사, 컴포넌트별 문서 예제 렌더 테스트
- 나머지 플랫폼 리소스 화면(§6.3): users, roles, permissions, audit-logs, files
- 생성기 `gen:resource`, 레시피, skill
- M1이 미룬 것: 기본 아이콘, `DataTable.NumberCol`·expand·열 선택기·저장한 쿼리, 실시간 `me.updated`, M2 코드에 닿는 테스트 품질 지적

**Architecture:**

- 구조는 M1과 같다. 화면층은 `src/admin/`(진입점 `@/admin`)에, provider는 `src/providers/`, 리소스는 `src/resources/<name>/`에 둔다.
  - 로직은 ra-core 5.15.7의 `*Base`·`use*Controller`를 그대로 쓴다.
  - 화면은 Astryx 0.7.17 컴포넌트로 짠다.
- 1:1 목록
  - 부록 A의 이름 목록을 `src/admin/parity/react-admin-5.15.7.json`에 고정한다.
  - `src/admin/parity/parity.test.ts`가 목록을 진입점과 대조한다.
  - 아직 만들지 않은 이름은 테스트의 `pendingNames`에 둔다. Task마다 자기 이름을 빼고 구현한다. Task 25가 배열을 지운다.
- 업로드와 실시간은 설계 §7.2의 두 예외 그대로 브라우저가 직접 연결한다.
  - 업로드: presigned PUT. 티켓·파일 생성은 `/bff/api`를 거친다.
  - 실시간: socket.io.

**Tech Stack:**

- M1과 같은 것: Next 16.3.8, React 19.3.0, ra-core 5.15.7, Astryx 0.7.17(`@astryxdesign/core`·`theme-neutral`·`cli`), Vitest 5, Testing Library, Playwright 1.63
- M2가 더하는 의존성
  - `lucide-react 1.49.0`: web과 같은 버전
  - `dompurify`
  - `@tiptap/*` 3.x(D7)

**Spec:** `docs/superpowers/specs/2026-11-28-nextjs-admin-astryx-design.md`의 다음 절이다.

- §10 항목 2
- §6.1–6.3, §7.2–7.6
- §9.1, §9.3, §9.4
- §11

## Global Constraints

- 템플릿은 저장소의 다른 폴더를 참조하지 않는다. web의 생성기 코드를 가져올 때는 복사해 템플릿 안에 둔다.
- `contract/openapi.yaml`, `**/generated/**`, `src/lib/api/schema.d.ts`는 직접 고치지 않는다. M2는 계약을 바꾸지 않는다(D18). 화면에 계약이 모자라면 멈추고 보고한다.
- 공유 원본(`shared/nextjs`)은 M2에서 고치지 않는다. 공유 사본(`src/lib/**` 등)은 가져다 쓰기만 한다.
- `.env`는 읽거나 출력하지 않는다. 키는 `.env.example`과 `src/lib/env.ts`에서 본다.
- Docker가 필요한 확인은 PR CI에서만 한다. 개발 compose 프로젝트 `fastapi`·`joon`·`nestjs`와 그 볼륨은 쓰거나 내리지 않는다.
- M3 범위는 건드리지 않는다: FastAPI·NestJS 템플릿, create CLI, `admin-e2e` 실행기, `scripts/src/verify-templates/dependencies.ts`.
- 의존성
  - 버전은 정확히 고정한다(`^`·`~` 금지). `minimumReleaseAge: 1440`과 `overrides.typescript: 6.0.3`을 유지한다.
  - 새 의존성은 D19의 것만 더한다.
  - ra-ui-materialui의 보조 의존성(`lodash`, `inflection`, `query-string`, `react-dropzone`, `react-hotkeys-hook`, `css-mediaquery`)은 더하지 않는다. 필요한 곳은 작은 함수나 ra-core 유틸을 쓴다.
- 포트(R8)는 M1과 같다: dev 3001, 단독 목 4011, E2E admin 3101·목 4111.
- 1:1 규칙(§6.2)
  - 이름·props·기본값·자식 조합·동작은 react-admin 5.15.7과 같다. MUI 전용 props(`sx`, MUI 테마, MUI 컴포넌트를 받는 props)는 받지 않고 `className`을 받는다.
  - 원본은 아래 명령으로 읽는다. 저장하지 말고 출력만 본다.
    - 소스: `gh api 'repos/marmelab/react-admin/contents/packages/ra-ui-materialui/src/<경로>?ref=v5.15.7' -H 'Accept: application/vnd.github.raw'`
    - 문서: `…/contents/docs/<Name>.md?ref=v5.15.7`
  - 다른 점은 Task마다 `docs/architecture.md`의 "MUI와 다른 점"에 그 Task 이름의 절을 더해 적는다.
- Astryx
  - 사용법은 추측하지 않는다. 쓰기 전에 `pnpm exec astryx component <Name>`으로 props를 확인한다.
  - 표의 Astryx 조합이 실제 props와 다르면 Astryx를 따르고 "MUI와 다른 점"에 적는다.
  - 화면 코드에는 원시 `<div>`/`<span>`, `style`, 가져온 CSS, 하드코딩한 색·px가 없다(M1 Task 3 린트).
  - 예외는 D7의 `section.ra-rich-text` 하나다.
- 계층
  - 화면(`src/resources/**`)은 `@/admin`만 가져온다.
  - `src/admin`은 앱 코드(`providers`·`bff`·`resources`·`app`·`lib`·`themes`)를 가져오지 않는다.
  - 화면층 테스트는 `scripts/test/admin-render.tsx`(`renderAdmin`, `testTheme`, `createI18nProvider`)를 상대 경로로 가져온다.
- 로딩 문구 검사(`scripts/check/loading-copy.ts`)는 `.tsx`의 `"loading"` 문자열(타입 키 포함)과 메시지의 `로딩 중`·`불러오는 중`을 막는다. 번역 키 상수는 `.ts`에 두고(`src/admin/layout/keys.ts`처럼), 한국어 문구는 "진행 중"처럼 쓴다.
- 앱 문구는 polyglot(`%{x}`)이고 ko·en 둘 다에 넣는다. ra 기본 키(`ra.*`)의 한국어는 `src/providers/i18n/ra-ko.ts`에 있다. 새 `ra.*` 키를 쓰면 그 파일에 한국어를 더한다.
- 소스 400줄·테스트 600줄을 넘기지 않는다. 넘으면 같은 폴더에 파일을 나눈다.
- 화면층 테스트는 jsdom(`// @vitest-environment jsdom`)이다. 토스트·대화상자 확인은 M1 보고의 규칙을 따른다.
  - `{ hidden: true }`로 찾는다.
  - `document.hasFocus` spy를 둔다.
  - undoable 완료는 가짜 타이머로 4000ms를 넘긴다.
- 커밋
  - Conventional Commits다. type·scope는 영어, 요약·본문은 한국어다.
  - AI 언급 trailer를 붙이지 않는다. 작성자는 `builder-shin <root.jwshin@gmail.com>`이다. main에 직접 커밋하지 않는다.
- **공통 마감 절차.** 이름을 내는 Task(3–19)는 끝에 아래를 모두 한다. 각 Task의 "공통 마감"은 이것을 가리킨다.
  1. 그 Task의 이름(부록 B의 같은 Task 줄)을 `src/admin/index.ts`에서 낸다. 타입(`<Name>Props`)도 함께 낸다.
  2. `src/admin/parity/parity.test.ts`의 `pendingNames`에서 그 이름들을 지운다.
  3. 부록 B의 "문서 예제" 이름마다 `"<Name> 문서 예제"`로 시작하는 렌더 테스트를 둔다(D4).
  4. `docs/architecture.md`의 "MUI와 다른 점"에 그 Task 절을 더한다.
  5. 아래 확인이 모두 통과해야 한다.
     - `pnpm --dir templates/nextjs-admin exec vitest run <Task 폴더> src/admin/parity`
     - `pnpm --dir templates/nextjs-admin check`: 성공 한 줄
     - 루트 `pnpm check`: 성공 한 줄
  6. 커밋한다.

## 결정 (설계가 빌더에게 맡긴 것과 M1이 남긴 것)

| #   | 항목                       | 결정                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | 1:1 목록 출처와 형식       | v5.15.7의 세 곳에서 뽑는다: `docs/Reference.md`, `packages/ra-ui-materialui/src/index.ts`(하위 `export *` 전부), `packages/ra-input-rich-text/src/index.ts`. 세 번째는 `RichTextInput` 문서 예제가 그 이름(`RichTextInputToolbar`·`LevelSelect` 등)을 쓰기 때문에 넣는다. JSON 키는 `components`(130), `hooks`(60), `exports`(135), `excluded`(이름→이유, 98)다. 값 export만 검사한다. 타입은 런타임에 없어 검사하지 않는다. ra-core에서 오는 이름은 `export * from "ra-core"`가 이미 낸다 |
| D2  | 제외 이름                  | `FilterValue`는 Reference.md에 Enterprise 아이콘이 없지만 자기 문서가 Enterprise(`@react-admin/ra-form-layout`)라고 밝힌다. §2.3에 따라 뺀다. 나머지 97개는 MUI에만 의미가 있다: `*Classes` 71개, MUI 테마 객체·문맥 14개, `sx` 문맥 2개, styled 루트·접두사·스타일 6개, MUI 서랍 폭 상수 2개, `DeviceTestWrapper`, `HideOnScroll`(부록 A4)                                                                                                                                                                                                           |
| D3  | 점진 검사                  | `parity.test.ts`의 `pendingNames`는 아직 없는 이름이다. 테스트는 두 방향을 본다. 목록 이름 가운데 `pendingNames`에 없는 것은 진입점에 있어야 하고, `pendingNames`의 이름은 진입점에 없어야 한다. 그래서 Task가 이름을 빼면 테스트가 먼저 실패하고, 구현하면 통과한다. Task 25가 배열을 지운다                                                                                                                                                                                                                                                   |
| D4  | 문서 예제 테스트           | 대상은 `components`의 130개다(§9.3 "컴포넌트마다"). 테스트 제목은 `"<Name> 문서 예제"`로 시작한다. `docs/<Name>.md`(색인 링크가 가리키는 문서·앵커)의 첫 Usage 코드를 옮긴다. import만 `@/admin`으로 바꾸고, `<Admin>`에는 필수 `theme={testTheme}`를 더한다. 데이터는 `testDataProvider`나 가짜로 주고, 예제가 보이는 결과 하나 이상을 단언한다. `parity.test.ts`가 `src/admin/**/*.test.tsx`의 문자열 `"<Name> 문서 예제`로 존재를 확인한다. ra-ui-only 부품(`exports`)은 export 검사만 한다                                       |
| D5  | 기본 아이콘                | `lucide-react 1.49.0`(web과 같다. neutral 테마의 아이콘도 lucide다)의 그림을 Astryx `registerIcons`에 `ra:<이름>` 네임스페이스로 등록한다(`src/admin/core/icons.tsx`, Admin이 import한다). 대응: create `Plus`, edit `Pencil`, show `Eye`, delete `Trash2`, save `Save`, list `List`, export `Download`, refresh `RefreshCw`, clone `Copy`, update `Check`, add `CirclePlus`, remove `CircleMinus`, up `ArrowUp`, down `ArrowDown`, sort `ArrowUpDown`, lightMode `Sun`, darkMode `Moon`, language `Languages`, user `CircleUser`, logout `LogOut`, dashboard `LayoutDashboard`, expand `ChevronRight`, collapse `ChevronDown`, columns `Columns3`, configure `Settings`, savedQuery `Bookmark`, filter `Filter`, close `X`, prev `ChevronLeft`, next `ChevronRight`, file `File`, true `Check`, false `X`. 1.49.0에 없는 이름은 가장 가까운 것을 쓰고 Task 3 보고에 적는다. ToggleThemeButton의 ☀/☾는 `ra:lightMode`·`ra:darkMode`로 바꾼다. 리소스 메뉴의 기본 아이콘은 ra처럼 `ra:list`다. **수정(test-infra, 컨트롤러 결정):** 등록 방식을 `registerIcons`에서 테마 범위의 `withRaIcons(theme)`로 바꿨다. Admin이 받은 테마를 감싸 `Theme`에 넘긴다. Astryx가 개발 모드에서만 "Prefer `defineTheme({ icons })`"를 권하고, import 때 전역 부작용이 없어야 하기 때문이다 |
| D6  | 합친 버튼의 두 이름        | M1의 `DeleteButton`·`BulkDeleteButton`은 그대로 두고 `DeleteWithUndoButton`·`DeleteWithConfirmButton`·`BulkDeleteWithUndoButton`·`BulkDeleteWithConfirmButton`을 `mutationMode`를 고정한 얇은 래퍼로 낸다(`undoable` / `pessimistic`). `UpdateButton`·`BulkUpdateButton`도 같은 구조다. 확인 모드의 쿼리 무효화 유지(M1 Task 12 판정)를 Update 쪽에도 적용한다                                                                                                                                                      |
| D7  | 리치 텍스트                | `@tiptap/{core,pm,react,starter-kit,extension-color,extension-highlight,extension-image,extension-text-align,extension-text-style}`는 모두 같은 정확한 3.x 버전이다. 버전은 `pnpm view @tiptap/react time --json`에서 3.20.4 이상이고 1440분보다 오래된 가장 새 것으로 고른다. `dompurify`도 같은 규칙으로 3.4.17 이상에서 고른다. HTML은 `section.ra-rich-text`(`dangerouslySetInnerHTML`, DOMPurify를 거친 값만)로 그린다. 본문 서식은 `src/app/rich-text.css`에 토큰(`var(--*)`)만으로 쓰고 `globals.css`가 import한다. 테스트가 이 파일에 hex·px가 없는지 본다(§2.4, R13) |
| D8  | 파일 업로드                | dataProvider의 `create`·`update`가 처리한다. 대상은 선언의 to-one 관계 중 `type: "files"`인 키(예: `coverImageId`)다. 값이 `{ rawFile: File }`이면 아래 순서로 올린 뒤 그 id로 바꾼다. 어느 단계든 실패하면 리소스 요청을 보내지 않고 `HttpError`를 던진다. 값이 문자열 id면 그대로 두고, `null`이면 관계를 끊는다. `toRecord`는 리소스 `meta`를 `record.meta`로 남긴다. 그래서 화면은 `meta.downloadUrl`을 쓴다 |
|     |                            | 1. `POST /bff/api/files`: `{filename, contentType, size}`<br>2. `meta.upload.url`에 `PUT`: `meta.upload.headers`를 붙인다. 브라우저가 직접 보낸다<br>3. `PATCH /bff/api/files/{id}`: `{status:"ready"}` |
| D9  | 생성·수정 전용 쓰기 필드   | users는 생성(`email`, `password`, `name`, `locale`)과 수정(`status`)의 속성이 다르다. 그래서 `ResourceDeclaration`에 선택 키 `createOnly`·`updateOnly`를 더한다. `create`는 `writable`+`createOnly`, `update`는 `writable`+`updateOnly`만 보낸다. `resources.test.ts`는 POST에 `writable`+`createOnly`, PATCH에 `writable`+`updateOnly`를 대조한다                                                                                                                                                                                                     |
| D10 | 등록 형식                  | `src/resources/index.ts`는 `declarations`와 `resources: ResourceProps[]`를 낸다. `admin-app.tsx`는 `resources.map((r) => <Resource key={r.name} {...r} />)`이다. 생성기는 `index.ts` 하나만 고친다                                                                                                                                                                                                                                                                                                                                             |
| D11 | 서버가 거절하는 삭제       | users·roles의 삭제는 `mutationMode="pessimistic"`과 확인 대화상자를 쓴다. 서버는 자기 자신이면 403, 마지막 관리자면 422, 시스템 역할이면 422 `role.system_role_protected`로 거절한다. undoable이면 행이 먼저 사라졌다가 되살아나므로 쓰지 않는다. 두 화면은 일괄 삭제를 두지 않는다(`bulkActionButtons={false}`). 시스템 역할(`isSystem`)은 `DeleteButton`을 그리지 않는다                                                                                                                                                       |
| D12 | 실시간 `me.updated`        | 아래 네 부분으로 짠다. 글 채널(`post.*`) 구독은 admin에 두지 않는다(YAGNI) |
|     |                            | - BFF: `proxyRoutes`에 `"/realtime-tickets": ["POST"]`를 연다.<br>- `src/providers/realtime.ts`의 `connectRealtime`이 티켓으로 socket.io에 붙는다.<br>- 주소: `page.tsx`가 요청 때(`await connection()`) `getEnv().NEXT_PUBLIC_REALTIME_URL`을 읽어 `AdminEntry realtimeUrl`로 넘긴다.<br>- `me.updated`: `authProvider.invalidate()` 뒤 `queryClient.invalidateQueries({ queryKey: ["auth"] })`다. `canAccess`·`getIdentity`·`getPermissions`·`checkAuth`가 다시 돈다.<br>- `session.revoked`나 티켓 401: `authProvider.checkAuth({})`가 거절하면 `window.location.assign("/login")`이다. |
| D13 | 날짜 필터                  | dataProvider가 `Date` 필터 값을 `toISOString()`으로 보낸다(M1 Task 7 지적). audit-logs의 기간 필터는 `DateTimeInput`이고 `parse={toIsoDateTime}`이다. ra `DateTimeInput`은 시간대가 없는 `YYYY-MM-DDTHH:mm`을 내고 계약은 `utcDateTime`을 요구하기 때문이다                                                                                                                                                                                                                                                                               |
| D14 | Datagrid                   | `Datagrid`는 필드 자식을 `DataTable.Col`로 바꿔 넘기는 어댑터다(`label`·`source`·`sortable={false}`→`disableSort`·`sortBy`·`sortByOrder`·`textAlign`→`align`). `DatagridBody`·`DatagridRow`·`DatagridCell`·`DatagridHeader`·`DatagridHeaderCell`·`DatagridLoading`은 DataTable의 같은 부품을 감싼다. `Pure*`는 그 `memo`다. 부품의 props가 ra Datagrid 부품과 다른 점은 문서에 적는다                                                                                                                                                         |
| D15 | `useMediaQuery`            | 인자는 문자열 쿼리나 `(theme) => string`이다. 함수에는 `{ breakpoints: { up, down, between, only } }`를 넘기고 값은 MUI 기본값(xs 0, sm 600, md 900, lg 1200, xl 1536)이다. `useSyncExternalStore`와 `window.matchMedia`로 읽는다. 옵션은 ra 문서의 `noSsr`만 받는다                                                                                                                                                                                                                                                                       |
| D16 | 생성기 `gen:resource`      | 계약이 먼저다. `contract/openapi.yaml`에 `GET /api/v1/<name>`이 없으면 거절한다. 만드는 것은 아래 네 가지다. 이름·충돌·포맷 규칙은 web `gen:feature`를 복사해 따른다 |
|     |                            | - 선언: `resource.ts`를 계약에서 만든다(정렬·필터·관계·쓰기 필드·권한)<br>- 화면: 골든 posts 화면을 복사하고 이름을 바꾼다<br>- 등록: `src/resources/index.ts`, `src/bff/routes.ts`(계약에 있는 메서드만), `messages/{ko,en}.json`의 `resources.<name>`<br>- 표시: 골든의 `gen:resource:` 표시(`빼기`, `빼기 시작`·`빼기 끝`, `그대로`, `고칠 곳 — 설명`) |
| D17 | 레시피와 skill             | `docs/recipes/add-resource.md`와 `.claude/skills/add-resource/SKILL.md`를 둔다. `docs/recipes/add-component.md`와 `.claude/skills/add-component/SKILL.md`도 둔다. 뒤의 것은 화면층 부품을 1:1로 더하거나 고칠 때의 절차다. skill은 레시피를 읽고 명령을 부르는 얇은 포장이다(하네스 표준)                                                                                                                                                                                                                                                       |
| D18 | 계약                       | 바꾸지 않는다. M0가 더한 `GET /files`·`files:read`, `GET /permissions/{id}`, `POST·DELETE /users`, `filter[id]`로 모든 화면이 된다. roles의 `permissions`는 관계가 아니라 권한 코드 배열 속성이고, `ReferenceArrayInput source="permissions" reference="permissions"`가 그대로 쓴다. 파일 삭제는 계약상 소유자 몫이라 admin에 열지 않는다                                                                                                                                                                                                      |
| D19 | 새 의존성                  | 세 가지뿐이다: `lucide-react 1.49.0`(Task 3), `dompurify`(Task 5), `@tiptap/*`(Task 11). 파일 끌어 놓기는 Astryx `FileInput`, 자동완성은 `Typeahead`·`Tokenizer`, 단축키 표시는 `Kbd`가 맡는다                                                                                                                                                                                                                                                                                                                                                   |
| D20 | `LoginWithEmail`           | `authProvider.login`은 `{ email }`과 `{ username }`을 모두 받는다(`email ?? username`). `LoginWithEmail`은 `source="email"` 칸의 `LoginForm`이다                                                                                                                                                                                                                                                                                                                                                                                                |
| D21 | 환경설정 편집기            | ra처럼 `AdminContext`가 ra-core `PreferencesEditorContextProvider`로 감싸고 `Layout`이 `<Inspector/>`를 그린다. Inspector는 Astryx `Drawer side="end"`다. ra의 끌어 옮기는 떠 있는 창과 다르다(문서에 적는다)                                                                                                                                                                                                                                                                                                                             |
| D22 | 열 선택기 순서             | `ColumnsSelectorItem`은 표시 체크박스와 위·아래 `IconButton`으로 순서를 바꾼다. 끌어 놓기는 없다. 저장 키는 ra-core DataTable과 같다                                                                                                                                                                                                                                                                                                                                                                                                           |
| D23 | 미룬 지적의 배정           | 아래처럼 M1 ledger의 지적을 그 코드를 만지는 Task에 넣는다. `lint`·BFF 내부 지적(M1 Task 3·4·5)은 M2 코드가 아니라 넣지 않는다 |
|     |                            | - Task 3: BulkDelete 실행 취소 테스트를 가짜 타이머로, `DeleteButton`의 `unselect([id], true)`, `scrollToTop`(`_scrollToTop` state), `Confirm` 이중 번역·진행 중 취소, `dom.ts` `close()`가 닫힌 dialog에 close를 쏘는 것<br>- Task 7: `SelectInput` 숨은 라벨 접근 이름 번역, `helperText`·`className` 중복<br>- Task 10: 네트워크 오류를 `ra.notification.http_error`로 번역<br>- Task 12: pessimistic Edit 툴바·`EditView` ShowButton·`alwaysEnable` 테스트, Toolbar `between` 정렬이 사용자 자식에도 걸리는 것<br>- Task 13: debounce·URL 동기화·perPage 변경 테스트<br>- Task 15: 행 선택을 칸 전체가 아니라 체크박스로, Fragment 자식의 Skeleton 열 수<br>- Task 18: `useCloseNotification`(ra-core `CloseNotificationContext`), 로그인 네트워크 오류 번역<br>- Task 20: `checkAuth`가 5xx·네트워크 오류에서 로그아웃하지 않는다<br>- Task 25: E2E의 하드코딩 문구 |
| D24 | E2E 수                     | 10개에서 19개로 는다. 더하는 것은 posts 커버 이미지 1, 실시간 1, users 3, roles 2, audit-logs 1, files 1이다                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Review Focus

1. **저장된 HTML의 스크립트:**
   - 위험: 글이나 메타데이터에 `<script>`, `onerror`, `javascript:` 링크가 든 HTML이 들어 있다. `RichTextField`가 이를 그대로 실행한다.
   - 테스트: Task 5 `RichTextField는 script 요소·on* 속성·javascript: 링크를 지운다`.
2. **업로드 도중 실패:**
   - 위험: presigned PUT이 403·네트워크 오류로 실패하거나 `PATCH ready`가 422(`file.upload_incomplete`)다. 이때 글이 pending 파일을 가리킨 채 저장되거나 폼 값이 사라진다.
   - 테스트: Task 10 `업로드 PUT이 실패하면 리소스 요청을 보내지 않고 오류를 던진다`, `ready 표시가 실패하면 저장하지 않는다`.
3. **서버가 거절하는 삭제:**
   - 위험: 자기 자신(403), 마지막 관리자(422), 시스템 역할(422)을 지우려 한다. 행이 사라진 듯 보이거나 오류가 번역되지 않는다.
   - 테스트: Task 21 `마지막 관리자 삭제가 422면 오류 문구를 보이고 행이 남는다`, E2E `자기 자신은 삭제하지 못하고 오류 알림이 보인다`. Task 22 `시스템 역할은 삭제 버튼이 없다`.
4. **시간대 없는 날짜 필터:**
   - 위험: 기간 필터가 `2026-11-01T09:00`나 `Date` 객체 문자열로 나가 계약이 400을 준다. 목록이 오류로 멈춘다.
   - 테스트: Task 23 `Date 필터 값은 toISOString으로 보낸다`, `감사 로그 기간 필터는 시간대가 붙은 ISO로 보낸다`.
5. **실시간 연결 실패:**
   - 위험: 티켓이 401이거나 소켓이 거절된다. 재연결이 무한히 돌거나, 세션이 끝났는데 화면이 남는다. 반대로 소켓이 죽었다고 화면이 막히면 안 된다.
   - 테스트: Task 20 `티켓 발급이 401이면 다시 연결하지 않고 세션 확인으로 넘긴다`, `연결 거절은 1초 뒤 새 티켓으로 한 번 다시 붙는다`.

---

### Task 0: 브랜치 준비

- [ ] **Step 1:** `git status`가 깨끗하고 현재 브랜치가 `feat/nextjs-admin`인지 확인한다. M2는 이 브랜치에서 이어 간다.
- [ ] **Step 2:** `git var GIT_AUTHOR_IDENT`와 `git var GIT_COMMITTER_IDENT`가 `builder-shin <root.jwshin@gmail.com>`로 시작하는지 확인한다.
- [ ] **Step 3:** `pnpm --dir templates/nextjs-admin check`와 루트 `pnpm check`가 지금 통과하는지 확인한다(출발점).

### Task 1: 1:1 목록과 검사 (§9.3, D1–D4)

**Files:**
- Create:
  - `src/admin/parity/react-admin-5.15.7.json`: 부록 A의 네 목록이다. 각 목록은 정렬하고, `excluded`는 이름→이유다.
  - `src/admin/parity/parity.test.ts`
- Modify: `docs/architecture.md`
  - "1:1 목록" 절을 더한다: 출처 세 곳, 고정 버전, 제외 규칙.
  - 목록을 다시 뽑는 `gh api` 절차도 적는다: tree를 읽고, `export *`를 따라가고, 값 export만 센다.

**Interfaces:**
- Produces:
  - JSON 모양: `{ "version": "5.15.7", "sources": string[], "components": string[], "hooks": string[], "exports": string[], "excluded": Record<string, string> }`
  - `parity.test.ts`의 두 배열
    - `pendingNames: string[]`: 처음 194개이고, 부록 B를 Task 주석(`// Task 3`)으로 묶는다.
    - `pendingExamples: string[]`: 처음 56개이고, 부록 B "Task 2" 줄이다. Task 2가 지운다.

- [ ] **Step 1: 목록을 쓴다.** 부록 A를 JSON으로 옮긴다.
  - 확인 명령: `node -e 'const j=require("./templates/nextjs-admin/src/admin/parity/react-admin-5.15.7.json");console.log(j.components.length,j.hooks.length,j.exports.length,Object.keys(j.excluded).length)'`
  - 출력이 `130 60 135 98`이어야 한다.
- [ ] **Step 2: 테스트를 쓴다.** `import * as admin from "../index"`와 JSON을 읽는다.
  - `1:1 목록의 이름은 pendingNames를 빼고 모두 @/admin에서 나온다`: 각 이름에 `expect(admin[name], name).toBeDefined()`다.
  - `pendingNames의 이름은 목록에 있고 아직 @/admin에 없다`: 목록 포함과 `admin[name] === undefined`를 본다.
  - `제외한 이름은 목록에 없고 이유가 비어 있지 않다`
  - `목록에는 중복이 없고 정렬돼 있다`
  - `문서 색인 컴포넌트는 문서 예제 테스트가 있다`
    - 대상은 `components` 가운데 `pendingNames`·`pendingExamples`에 없는 이름이다.
    - `src/admin/**/*.test.tsx`를 `readdirSync(…, { recursive: true })`로 읽는다. 각 이름에 대해 `"<Name> 문서 예제`를 담은 파일이 하나 이상이어야 한다.
- [ ] **Step 3: 통과를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/parity`가 PASS다. 지금 진입점이 내는 이름(M1 60개 + ra-core)은 pending이 아니므로 첫 테스트가 실제로 검사한다.
  - 대조도 본다. `pendingNames`에서 `CloneButton` 하나를 잠시 빼면 FAIL이어야 한다. 확인한 뒤 되돌린다.
- [ ] **Step 4: 문서를 고치고 확인한다.** 템플릿 check와 루트 `pnpm check`가 PASS다.
- [ ] **Step 5: 커밋한다.** 메시지는 `test(nextjs-admin): react-admin 5.15.7 1:1 목록과 진입점 검사`다.

### Task 2: M1·ra-core 부품의 문서 예제 테스트 (D4)

**Files:**
- Create(모두 jsdom)
  - `src/admin/core/ra-core-examples.test.tsx`: ra-core 14개
  - `src/admin/layout/examples.test.tsx`
  - `src/admin/field/examples.test.tsx`: 필드·입력
  - `src/admin/list/examples.test.tsx`
  - `src/admin/detail/examples.test.tsx`: 상세·폼·버튼
- Modify:
  - `src/admin/parity/parity.test.ts`: `pendingExamples`를 지운다.
  - 예제가 드러낸 1:1 결함이 있으면 그 M1 부품 파일을 고친다.

**Interfaces:**
- Consumes: `renderAdmin`, `testTheme`(`scripts/test/admin-render.tsx`). 부품은 `@/admin`에서 가져온다.

- [ ] **Step 1: 예제 테스트를 쓴다.** 부록 B "Task 2" 줄의 56개마다 `it("<Name> 문서 예제: <보이는 결과>")`를 하나씩 둔다.
  - 예: `List 문서 예제: 글 제목 두 개를 보인다`, `Authenticated 문서 예제: 로그인하지 않으면 checkAuth가 거절해 내용을 그리지 않는다`.
  - 예제 코드는 `docs/<Name>.md`의 첫 Usage 블록이다. 색인 링크가 `Buttons.md#…`처럼 앵커면 그 절의 블록이다.
- [ ] **Step 2: 실행한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin`을 돌린다.
  - 실패가 M1 부품의 1:1 결함(이름·기본값·자식 조합)이면 부품을 고친다.
  - Astryx 때문에 일부러 다른 것이면 예제 쪽 단언을 맞추고 "MUI와 다른 점"에 이미 있는지 확인한다. 없으면 더한다.
- [ ] **Step 3: `pendingExamples`를 지운다.** parity 테스트, 템플릿 check, 루트 `pnpm check`가 PASS다.
- [ ] **Step 4: 커밋한다.** 메시지는 `test(nextjs-admin): M1·ra-core 부품의 react-admin 문서 예제 렌더 테스트`다.

### Task 3: 기본 아이콘과 기본 버튼 (D5, D23)

**Files:**
- Create:
  - `src/admin/core/icons.tsx`
  - `src/admin/button/{Button,IconButtonWithTooltip,RefreshButton,RefreshIconButton,CloneButton,SkipNavigationButton,PrevNextButtons,SortButton,SelectAllButton}.tsx`
- Modify:
  - `package.json`: `lucide-react 1.49.0`
  - `src/admin/core/Admin.tsx`: `import "./icons"`
  - `src/admin/layout/{ToggleThemeButton,Menu,Confirm}.tsx`
  - 기본 아이콘을 다는 버튼: `src/admin/button/{CreateButton,EditButton,ShowButton,ExportButton,DeleteButton,BulkDeleteButton,SaveButton,ListButton}.tsx`
  - `scripts/test/dom.ts`
  - `src/admin/button/list-buttons.test.tsx`
- Test: `src/admin/button/buttons.test.tsx`, `src/admin/button/examples.test.tsx`

**Interfaces:**
- Produces:
  - `raIcons: Record<string, ComponentType>`. 키는 D5의 이름(접두사 없이)이고, 모듈을 불러오면 `registerIcons`에 `ra:<키>`로 등록된다. 화면층 부품은 `<Icon icon="ra:edit" />`나 버튼 `icon` 기본값으로 쓴다.
  - 부품 표(props는 ra 5.15.7 소스와 같다)

| 이름 | Astryx 조합과 결정 |
| --- | --- |
| `Button` | `label`(번역), `children`(아이콘), `alignIcon="left"`, `to`(있으면 링크), `disabled`, `size`, `color`. Astryx `Button`이다. `to`가 있으면 `href`(`LinkProvider`)이고, `color="error"`는 `variant="destructive"`다 |
| `IconButtonWithTooltip` | `label`(번역)과 `children`. Astryx `IconButton label`과 `Tooltip`이다. 클릭이 행으로 번지지 않게 막는다 |
| `RefreshButton`, `RefreshIconButton` | `label="ra.action.refresh"`, `icon=ra:refresh`. `useRefresh()`를 부른다 |
| `CloneButton` | `label="ra.action.clone"`, `scrollToTop=true`. 생성 화면으로 가며 `state: { record: <id 뺀 레코드>, _scrollToTop }`를 싣는다. ra-core `useRecordFromLocation`이 이를 읽는다. 생성 권한이 없으면 그리지 않는다 |
| `SkipNavigationButton` | `label="ra.navigation.skip_nav"`. `#main-content`로 가는 링크이고 포커스를 받을 때만 보인다. `Layout`은 AppShell의 건너뛰기를 이미 가지므로 이 버튼을 그리지 않는다 |
| `PrevNextButtons` | ra-core `usePrevNextController`. `ButtonGroup` 안에 앞·뒤 `IconButton`(ra:prev/ra:next)과 `ra.navigation.current_page` 문구를 둔다. `linkType="edit"`, `limit=1000` |
| `SortButton` | `fields`(필수), `label="ra.sort.sort_by"`. `DropdownMenu` + `DropdownMenuRadioGroup`이다. 같은 필드를 다시 고르면 방향을 바꾼다(ra와 같다) |
| `SelectAllButton` | `label="ra.action.select_all_button"`, `limit=250`. `useListContext().onSelectAll({ limit })`를 부르고, 전부 골랐거나 고를 것이 없으면 그리지 않는다 |

- 기존 부품 수정
  - ToggleThemeButton은 `ra:lightMode`·`ra:darkMode`를 쓴다.
  - Create·Edit·Show·Export·Delete·BulkDelete·Save·List 버튼은 기본 `icon`을 D5대로 단다.
  - `Menu.ResourceItem`은 리소스 `icon`이 없으면 `ra:list`다.
  - EditButton·ShowButton·ListButton·CloneButton은 `scrollToTop`이면 이동 state에 `_scrollToTop: true`를 싣는다.
  - `DeleteButton`은 `unselect([record.id], true)`를 부른다.
  - `Confirm`은 `title`·`content`를 한 번만 번역하고, `loading`이면 취소도 끈다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `buttons.test.tsx`에 다음을 넣는다.
  - `기본 버튼은 ra 아이콘을 그린다`: CreateButton 안에 `svg`가 있다. `icon={false}`면 없다.
  - `ToggleThemeButton은 해·달 아이콘을 그리고 글자 ☀/☾가 없다`
  - `CloneButton은 id를 뺀 레코드를 생성 화면 state로 넘긴다`: 이동한 location의 `state.record`에 `id`가 없다.
  - `RefreshButton은 목록 쿼리를 다시 부른다`: `getList`가 2번 불린다.
  - `PrevNextButtons는 현재 위치와 다음 레코드 링크를 보인다`
  - `SortButton은 고른 필드로 setSort하고 같은 필드를 다시 고르면 방향을 바꾼다`
  - `SelectAllButton은 onSelectAll을 부르고 모두 고르면 숨는다`
  - `EditButton은 scrollToTop이면 _scrollToTop state로 이동한다`
  - `DeleteButton은 삭제 뒤 모든 store에서 선택을 푼다`
  - `Confirm은 번역 키를 한 번만 번역하고 loading이면 두 버튼을 끈다`

  `list-buttons.test.tsx`의 BulkDelete 실행 취소 테스트는 가짜 타이머로 4000ms를 넘긴다. 같은 입력에서 실행 취소하지 않으면 `deleteMany`가 불린다는 대조 단언을 함께 둔다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/button src/admin/layout`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
  - `pnpm --dir templates/nextjs-admin add lucide-react@1.49.0 --save-exact`를 실행한다.
  - web과 겹치는 의존성 버전 검사(M1 Task 2 Step 3의 `node -e`)가 `same`을 출력해야 한다.
  - `dom.ts`의 `close()` stub은 열린 dialog에만 `close` 이벤트를 보낸다.
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): lucide 기본 아이콘과 기본 버튼 부품`이다.

### Task 4: 변경 버튼 (D6)

**Files:**
- Create: `src/admin/button/{UpdateButton,BulkUpdateButton,BulkExportButton}.tsx`
- Modify: `src/admin/button/{DeleteButton,BulkDeleteButton}.tsx`. 두 래퍼씩을 같은 파일에서 낸다.
- Test: `src/admin/button/update-buttons.test.tsx`, `src/admin/button/examples.test.tsx`

**Interfaces:**
- Consumes: Task 3의 `raIcons`, M1 `Confirm`
- Produces:

| 이름 | 결정 |
| --- | --- |
| `UpdateButton` | `data`(필수), `mutationMode="undoable"`, `mutationOptions`, `label="ra.action.update"`, `icon=ra:update`, `confirmTitle`·`confirmContent`(문자열). ra-core `useUpdate`다. `undoable`이면 바로 부르고, 아니면 `Confirm` 뒤에 부른다 |
| `UpdateWithUndoButton`, `UpdateWithConfirmButton` | `UpdateButton`에 `mutationMode`를 `undoable`/`pessimistic`으로 고정한다 |
| `BulkUpdateButton` | `data`(필수), `mutationMode="undoable"`. ra-core `useUpdateMany`다. 성공하면 `unselectAll()`이고 알림은 `ra.notification.updated`(`smart_count`)다 |
| `BulkUpdateWithUndoButton`, `BulkUpdateWithConfirmButton` | 위와 같은 고정 래퍼다 |
| `BulkExportButton` | `exporter`, `label="ra.action.export"`, `meta`, `icon=ra:export`. ra-core `useBulkExport`다 |
| `DeleteWithUndoButton`, `DeleteWithConfirmButton`, `BulkDeleteWithUndoButton`, `BulkDeleteWithConfirmButton` | M1 부품에 `mutationMode`를 고정한 래퍼다 |

- 확인 모드: 대화상자는 감싼 `onSuccess`/`onError`에서 닫는다. 호출 시점의 `onSettled`로 닫지 않아 훅의 쿼리 무효화가 남는다(M1 Task 12 판정).

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `update-buttons.test.tsx`에 다음을 넣는다.
  - `UpdateButton은 undoable이면 알림 뒤 update(data)를 부르고 실행 취소하면 부르지 않는다`
  - `UpdateButton pessimistic은 Confirm 뒤 update를 부르고 getList를 다시 부른다`
  - `BulkUpdateButton은 선택한 id로 updateMany(data)를 부르고 선택을 푼다`
  - `BulkExportButton은 선택한 레코드만 exporter에 넘긴다`
  - `고정 래퍼는 mutationMode를 바꿀 수 없다`: `DeleteWithConfirmButton mutationMode="undoable"`이어도 Confirm이 뜬다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/button`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): Update·BulkUpdate·BulkExport와 삭제 고정 버튼`이다.

### Task 5: 값 필드 (D7의 DOMPurify, Review Focus 1)

**Files:**
- Create:
  - `src/admin/field/{BooleanField,ChipField,EmailField,NumberField,UrlField,FunctionField,WrapperField,TextArrayField,RecordField,RichTextField,FileField,ImageField}.tsx`
  - `src/admin/layout/LinearProgress.tsx`
- Modify: `package.json`(`dompurify`)
- Test: `src/admin/field/value-fields.test.tsx`, `src/admin/field/examples.test.tsx`(이어 쓴다)

**Interfaces:**
- Consumes: M1 `FieldProps`(`src/admin/field/TextField.tsx`), `useFieldValue`
- Produces(공통 필드 props는 M1 `FieldProps`):

| 이름 | Astryx 조합과 결정 |
| --- | --- |
| `BooleanField` | `valueLabelTrue`, `valueLabelFalse`, `TrueIcon`, `FalseIcon`, `looseValue=false`. `Icon icon=ra:true/ra:false label=translate(…)`이다. 기본 라벨은 `ra.boolean.true/false`다 |
| `ChipField` | Astryx `Token label size="sm"`이다 |
| `EmailField` | `Link href="mailto:…"`. 클릭 전파를 막는다 |
| `NumberField` | `locales`, `options`, `transform`. `Intl.NumberFormat`이다. `locales`가 없으면 현재 ra 로케일이다(M1 DateField와 같다). 기본 `textAlign="right"` |
| `UrlField` | `content`, `target`. Astryx `Link`다 |
| `FunctionField` | `render(record, source)`. 결과를 `Text`로 감싸지 않고 그대로 그린다 |
| `WrapperField` | `children`만 그린다. `label`·`sortBy`는 열 머리용이다 |
| `TextArrayField` | `HStack gap wrap` 안에 값마다 `Token`이다 |
| `RecordField` | `source`, `label`, `field`, `render`, `children`, `variant="default"\|"inline"`, `empty`. `default`는 `FieldLabel` 위·값 아래인 `VStack`이고, `inline`은 `HStack`이다 |
| `RichTextField` | `stripTags=false`, `purifyOptions`. `section.ra-rich-text`의 `dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(value, purifyOptions) }}`다. `stripTags`면 `removeTags` 결과를 `Text`로 보인다 |
| `removeTags(input: string): string` | 태그를 지운 글자다. 정규식을 쓰지 않고 `DOMParser`의 `textContent`로 얻는다 |
| `FileField` | `src`, `title`, `target`, `download`, `ping`, `rel`. 값이 배열이면 목록이다. 각 항목은 `Link`이고 `ra:file` 아이콘이 붙는다 |
| `ImageField` | `src`, `title`. 값이 배열이면 목록이다. Astryx `Thumbnail src alt`다 |
| `LinearProgress` | `timeout=1000`. 지난 뒤 `ProgressBar` 불확정 상태를 보인다. 접근 이름은 `ra.page.loading` 상수다(`keys.ts`) |

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `value-fields.test.tsx`에 다음을 넣는다.
  - `BooleanField는 참·거짓 아이콘과 번역 라벨을 보이고 looseValue면 truthy를 참으로 본다`
  - `NumberField는 현재 로케일과 options로 서식한다`: `1234.5`가 ko는 `1,234.5`다. 통화 옵션 결과는 `Intl.NumberFormat`과 같다.
  - `EmailField·UrlField는 링크이고 행 클릭으로 번지지 않는다`
  - `RichTextField는 script 요소·on* 속성·javascript: 링크를 지운다`(Review Focus 1)
    - 입력: `<p>hi</p><script>x()</script><img src=x onerror=y()><a href="javascript:z()">l</a>`
    - 결과: `script`가 없다. `img`에 `onerror`가 없다. `a`의 href에 `javascript:`가 없다.
  - `RichTextField stripTags는 글자만 보인다`
  - `FileField·ImageField는 배열 값을 항목마다 그린다`
  - `RecordField inline은 라벨과 값을 한 줄에 둔다`
  - `LinearProgress는 timeout 전에는 아무것도 그리지 않는다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/field`가 FAIL이다.
- [ ] **Step 3: 구현한다.** `dompurify`를 D7의 규칙으로 고른 정확한 버전으로 더한다.
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 값 필드와 DOMPurify RichTextField`다.

### Task 6: 참조·반복 필드

**Files:**
- Create: `src/admin/field/{ArrayField,SingleFieldList,ReferenceArrayField,ReferenceManyField,ReferenceManyCount,ReferenceOneField,TranslatableFields}.tsx`, `src/admin/list/Count.tsx`
- Modify: `src/admin/field/ReferenceField.tsx`. 화면 부분을 `ReferenceFieldView`로 떼어 낸다.
- Test: `src/admin/field/reference-fields.test.tsx`, `src/admin/field/examples.test.tsx`

**Interfaces:**
- Consumes: Task 5 `ChipField`, M1 `DataTable`·`Pagination`·`Empty`·`ReferenceField`
- Produces:

| 이름 | 결정 |
| --- | --- |
| `ArrayField` | ra-core `ArrayFieldBase`. `children`(DataTable·SingleFieldList 등), `filter`, `perPage`, `sort` |
| `SingleFieldList` | `linkType="edit"`, `empty`, `gap=1`, `children`(기본은 레코드마다 `recordRepresentation`의 `ChipField`). 레코드마다 `RecordContextProvider`를 둔 `HStack wrap`이다. `linkType`이 있으면 Astryx `Link`로 감싼다 |
| `ReferenceArrayField`, `ReferenceArrayFieldView` | ra-core `ReferenceArrayFieldBase`. `children`의 기본은 `<SingleFieldList/>`다. `pagination`, `perPage=1000`, `filter`, `sort`, `queryOptions`를 받는다. 로딩은 `LinearProgress`다 |
| `ReferenceFieldView` | M1 `ReferenceField`의 화면 부분(링크·스피너·오류 아이콘)이다 |
| `ReferenceManyField` | ra-core `ReferenceManyFieldBase`. `target`(필수), `perPage=25`, `pagination`, `empty`, `filter`, `sort`, `debounce` |
| `ReferenceManyCount` | ra-core `ReferenceManyCountBase`. `link`면 대상 목록으로 가는 `Link`이고, 숫자는 `Text hasTabularNumbers`다 |
| `ReferenceOneField` | ra-core `ReferenceOneFieldBase`. `link`, `empty`, `queryOptions` |
| `Count` | `resource`, `filter`, `sort`, `link`, `timeout=1000`. `useGetList`의 `total`이다. 대기 중에는 `Spinner size="sm"`이다 |
| `TranslatableFields`, `TranslatableFieldsTab`, `TranslatableFieldsTabContent` | ra-core `useTranslatable`. `locales`(필수), `defaultLocale`, `groupKey`. `TabList`와 로케일마다 `Tab`을 두고, 고른 로케일의 필드만 그린다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `reference-fields.test.tsx`에 다음을 넣는다.
  - `ReferenceArrayField는 getMany 한 번으로 칩 목록을 보이고 각 칩은 편집 링크다`
  - `ReferenceManyField는 target 필터로 getManyReference를 부르고 결과를 DataTable로 보인다`
  - `ReferenceManyCount는 total을 숫자로 보이고 link면 대상 목록 필터 URL이다`
  - `ReferenceOneField는 첫 참조 레코드를 보인다`
  - `ArrayField는 배열 값을 목록 문맥으로 SingleFieldList에 준다`
  - `TranslatableFields는 탭을 바꾸면 그 로케일 값을 보인다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/field src/admin/list`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 참조·배열·번역 필드와 Count`다.

### Task 7: 기본 입력 (D23)

**Files:**
- Create: `src/admin/input/{BooleanInput,NullableBooleanInput,NumberInput,PasswordInput,DateInput,DateTimeInput,TimeInput,RadioButtonGroupInput,CheckboxGroupInput,SelectArrayInput,TextArrayInput,InputHelperText,LoadingInput,ResettableTextField}.tsx`
- Modify: `src/admin/input/{SelectInput,TextInput}.tsx`(D23 지적)
- Test: `src/admin/input/basic-inputs.test.tsx`, `src/admin/input/examples.test.tsx`

**Interfaces:**
- Consumes: M1 `CommonInputProps`·`useInputStatus`. 모든 입력은 `useInput`을 쓰고, 오류는 `status={useInputStatus(...)}`다.
- Produces:

| 이름 | Astryx 조합과 결정 |
| --- | --- |
| `BooleanInput` | `Switch`. 값이 없으면 `defaultValue=false`(ra와 같다) |
| `NullableBooleanInput` | `Selector`. 선택지는 `""`(`ra.boolean.null`), `"false"`, `"true"`이고, 값은 `null`/`false`/`true`로 바꾼다. `nullLabel`·`falseLabel`·`trueLabel` |
| `NumberInput` | `NumberInput`. `step="any"`, `min`, `max`. 비우면 `null`이다 |
| `PasswordInput` | `TextInput type="password"`와 보이기 전환 `IconButton`. `initiallyVisible=false`이고, 라벨은 `ra.input.password.toggle_visible/hidden`이다 |
| `DateInput` | `DateInput`. 값은 `YYYY-MM-DD` 문자열이다. `format`은 Date·ISO를 그 날짜로 바꾸고, 비우면 `null`이다. ra와 같이 타임존 변환이 없다 |
| `DateTimeInput` | `DateTimeInput`. 값은 ra처럼 `YYYY-MM-DDTHH:mm` 지역 문자열이다. `format`은 Date·ISO를 지역 시각으로 바꾼다 |
| `TimeInput` | `TimeInput`. 값은 `HH:mm`이다 |
| `RadioButtonGroupInput` | `RadioList`·`RadioListItem`, `row=true`면 `orientation="horizontal"`. 선택지는 `useChoices`다 |
| `CheckboxGroupInput` | `CheckboxList`·`CheckboxListItem`. 값은 원래 id 배열이다 |
| `SelectArrayInput` | `MultiSelector triggerDisplay="badges"`. 옵션 값은 `String(id)`이고 원래 id로 되돌린다 |
| `TextArrayInput` | `Tokenizer`. 검색 원본은 입력한 글자를 그대로 하나 제안한다. 값은 문자열 배열이다 |
| `InputHelperText` | `helperText`와 오류 메시지를 번역해 보인다. `FieldStatus`·`Text type="supporting"`이다 |
| `LoadingInput` | 라벨과 `Skeleton` 입력 칸 높이다. `timeout=1000` |
| `ResettableTextField` | `TextInput`에 `hasClear`를 단다. `resettable`이 이것을 쓴다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `basic-inputs.test.tsx`에 다음을 넣는다.
  - `비운 NumberInput·DateInput·DateTimeInput은 null을 낸다`: 저장한 값이 `""`가 아니라 `null`이다.
  - `NullableBooleanInput은 세 상태를 null·false·true로 낸다`
  - `PasswordInput은 전환 버튼으로 값을 보이고 숨긴다`
  - `DateTimeInput은 ISO 값을 지역 시각으로 보이고 고친 값을 지역 문자열로 낸다`
  - `CheckboxGroupInput·SelectArrayInput은 숫자 id를 원래 형으로 되돌린다`
  - `TextArrayInput은 입력한 글자를 토큰으로 더하고 지운다`
  - `RadioButtonGroupInput은 선택지를 번역하고 필수 오류를 보인다`
  - `SelectInput은 숨은 라벨의 접근 이름도 번역한다`(D23)
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/input`가 FAIL이다.
- [ ] **Step 3: 구현한다.** `SelectInput`의 `helperText`·`className` 중복 처리를 `InputHelperText` 하나로 모은다.
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 불리언·숫자·날짜·선택 기본 입력`이다.

### Task 8: 참조·자동완성 입력과 생성 제안

**Files:**
- Create: `src/admin/input/{AutocompleteInput,AutocompleteArrayInput,ReferenceInput,ReferenceArrayInput,ReferenceError,useCreateSuggestion}.tsx`
- Modify: `src/admin/input/{SelectInput,SelectArrayInput}.tsx`. `create`·`onCreate`·`createLabel`을 더한다.
- Test: `src/admin/input/reference-inputs.test.tsx`, `src/admin/input/examples.test.tsx`

**Interfaces:**
- Consumes: Task 7 `SelectArrayInput`, ra-core `ReferenceInputBase`·`ReferenceArrayInputBase`·`useSupportCreateSuggestion`·`useChoicesContext`
- Produces:

| 이름 | 결정 |
| --- | --- |
| `AutocompleteInput` | `Typeahead`. 아래 규칙을 따른다 |
|  | - `searchSource`는 `ChoicesContext`의 `setFilters`(`filterToQuery`, 기본 `q`)를 `debounce=250` 뒤 부르고 `allChoices`를 돌려준다.<br>- `optionText`·`optionValue`·`translateChoice`·`emptyText`·`filterToQuery`·`matchSuggestion`·`shouldRenderSuggestions`·`isPending`을 받는다.<br>- `create`·`onCreate`·`createLabel`·`createItemLabel`을 받는다. 생성 제안은 `ra.action.create_item` 항목이다 |
| `AutocompleteArrayInput` | `Tokenizer`. 같은 검색 원본이고 값은 id 배열이다 |
| `ReferenceInput` | `ReferenceInputBase`. `children`의 기본은 `<AutocompleteInput/>`다. `perPage=25`, `sort`, `filter`, `enableGetChoices`를 받는다 |
| `ReferenceArrayInput` | `ReferenceArrayInputBase`. `children`의 기본은 `<AutocompleteArrayInput/>`다 |
| `ReferenceError` | `label`과 `error`. 입력 자리에 오류 상태의 `TextInput isDisabled`를 둔다 |
| 생성 제안 | `create` 요소는 ra처럼 `CreateSuggestionContext` 안에서 대화상자로 그린다. 고른 레코드는 `onCreate` 결과로 값에 들어간다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `reference-inputs.test.tsx`에 다음을 넣는다.
  - `ReferenceInput은 기본 AutocompleteInput으로 입력한 글자를 q 필터로 getList한다`: 250ms 뒤 `filter.q`다.
  - `ReferenceInput은 현재 값의 레코드를 getMany로 보인다`
  - `ReferenceArrayInput은 고른 id 배열을 저장하고 토큰으로 보인다`
  - `AutocompleteInput onCreate는 새 선택지를 만들고 값으로 고른다`
  - `SelectInput create 요소는 대화상자에서 만든 레코드를 고른다`
  - `참조 목록 읽기가 실패하면 ReferenceError를 보인다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/input`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 참조·자동완성 입력과 생성 제안`이다.

### Task 9: 배열·번역 입력

**Files:**
- Create: `src/admin/input/ArrayInput/{ArrayInput,SimpleFormIterator,SimpleFormIteratorItem,AddItemButton,RemoveItemButton,ReOrderButtons}.tsx`, `src/admin/input/{TranslatableInputs,TranslatableInputsTabs,TranslatableInputsTab,TranslatableInputsTabContent}.tsx`
- Test: `src/admin/input/array-inputs.test.tsx`, `src/admin/input/examples.test.tsx`

**Interfaces:**
- Consumes: ra-core `ArrayInputBase`·`SimpleFormIteratorBase`·`SimpleFormIteratorItemBase`·`useTranslatable`, Task 3 아이콘
- Produces:

| 이름 | 결정 |
| --- | --- |
| `ArrayInput` | `ArrayInputBase`. `Field` 라벨과 오류를 그린다 |
| `SimpleFormIterator` | `SimpleFormIteratorBase`. 각 항목은 `Card` 안의 `VStack`과 `HStack`이다. `HStack`은 순번·입력·버튼으로 이뤄진다 |
|  | - props: `addButton`, `removeButton`, `reOrderButtons`, `disableAdd`, `disableRemove`(불리언이나 함수), `disableReordering`, `disableClear`, `inline`, `getItemLabel`, `fullWidth`(무시) |
|  | - 지우기 전체(`ra.action.clear_array_input`)는 `Confirm` 뒤에 한다 |
| `AddItemButton`, `RemoveItemButton`, `ReOrderButtons` | `IconButtonWithTooltip`이고 아이콘은 `ra:add`·`ra:remove`·`ra:up`/`ra:down`이다. 라벨은 `ra.action.add`·`ra.action.remove`·`ra.action.move_up`/`move_down`이다 |
| `TranslatableInputs` 계열 | `locales`, `defaultLocale`, `groupKey`, `selector`. `TabList`이고, 오류가 있는 로케일 탭에 `endContent` 오류 점(`StatusDot`)을 단다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `array-inputs.test.tsx`에 다음을 넣는다.
  - `SimpleFormIterator는 항목을 더하고 지우고 순서를 바꿔 배열로 저장한다`
  - `disableRemove 함수가 참인 항목은 지우기 버튼이 없다`
  - `전체 지우기는 확인한 뒤에만 비운다`
  - `TranslatableInputs는 로케일별 값을 groupKey 경로로 저장하고 오류 탭에 표시를 단다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/input`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): ArrayInput·SimpleFormIterator와 번역 입력`이다.

### Task 10: 파일 입력과 업로드, posts 커버 이미지 (D8, Review Focus 2)

**Files:**
- Create: `src/admin/input/{FileInput,ImageInput,ImageInputPreview}.tsx`, `src/providers/data/upload.ts`
- Modify:
  - `src/providers/data/{index,jsonapi,errors}.ts`
  - `src/bff/routes.ts`: `"/files": ["POST"]`, `"/files/{id}": ["GET", "PATCH"]`
  - `src/resources/posts/{resource.ts,PostEdit.tsx,PostCreate.tsx,PostShow.tsx}`
  - `messages/{ko,en}.json`: `resources.posts.fields.coverImageId`
  - `e2e/posts.spec.ts`
  - 목의 스토리지 CORS(`STORAGE_ALLOWED_ORIGINS`)에 E2E 출처 3101이 없으면 `e2e/targets/app.ts`의 `mockEnvironment`에 더한다.
- Test: `src/providers/data/upload.test.ts`, `src/admin/input/file-inputs.test.tsx`, `src/admin/input/examples.test.tsx`, `src/bff/routes.test.ts`(이어 쓴다)

**Interfaces:**
- Consumes: Task 5 `ImageField`·`FileField`, M1 dataProvider `toDocument`·`declare`
- Produces:
  - `FileInput`
    - props: `accept`, `multiple=false`, `maxSize`, `minSize`, `placeholder`, `labelSingle="ra.input.file.upload_single"`, `labelMultiple="ra.input.file.upload_several"`, `options`, `onRemove`, `removeIcon`, `validateFileRemoval`, `children`(미리보기 필드)
    - Astryx `FileInput`이다. 값은 ra와 같이 `{ rawFile, src: URL.createObjectURL(rawFile), title: rawFile.name }`(배열 또는 하나)다.
    - `children`은 값마다 `RecordContextProvider` 안에서 그린다.
  - `ImageInput`: `FileInput`에 `accept={{ "image/*": [] }}`와 `labelSingle/Multiple`의 `ra.input.image.*`를 준다.
  - `ImageInputPreview`: 미리보기 한 칸이다. `Thumbnail`의 `onRemove`가 `validateFileRemoval` 뒤에 값을 지운다. ra 내부 `FileInputPreview`를 공개 이름으로 낸다.
  - `uploadFile(file: File, options: { fetch; locale }): Promise<string>`(`upload.ts`): D8의 세 요청을 차례로 보내고 파일 id를 돌려준다. 실패하면 `HttpError`다.
    - 메시지는 `errors.<계약 코드>`이고, 계약 코드가 없으면 `ra.notification.http_error`다.
    - 실패한 요청의 `status`를 담는다. PUT 실패는 0이나 응답 상태다.
  - dataProvider의 `create`·`update`는 `toDocument` 전에 `files` 관계 키의 `{ rawFile }` 값을 `uploadFile`로 바꾼다. `toRecord`는 `resource.meta`가 있으면 `record.meta`로 둔다.
  - 네트워크 오류(`TypeError`)는 `HttpError("ra.notification.http_error", 0)`으로 바꾼다(D23).
  - posts 변경
    - `postsDeclaration.writable`에 `"coverImageId"`를 더한다.
    - Edit·Create 폼: `<ImageInput source="coverImageId" format={toImageValue}><ImageInputPreview/></ImageInput>`. `toImageValue`는 문자열 id를 `{ id }`로, 나머지는 그대로 둔다.
    - 미리보기는 새 파일이면 `ImageField source="src"`다. 기존 id면 `ReferenceField source="id" reference="files" link={false}`와 `ImageField source="meta.downloadUrl"`이다.
    - Show: `ReferenceField source="coverImageId" reference="files" link={false}`와 `ImageField source="meta.downloadUrl"`이다.
    - `files`를 화면 없는 `Resource`로 등록하는 일은 Task 23이 한다. 그 전에는 `posts/index.tsx` 옆에 두지 않고 `src/resources/index.ts`에 `{ name: "files" }`를 임시로 더한다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `upload.test.ts`
    - `파일을 만들고 presigned URL에 헤더를 붙여 PUT한 뒤 ready로 표시하고 id를 돌려준다`: 요청 순서와 본문을 본다.
    - `업로드 PUT이 실패하면 리소스 요청을 보내지 않고 오류를 던진다`(Review Focus 2): dataProvider `update`에서 `PATCH /bff/api/posts/…`가 불리지 않는다.
    - `ready 표시가 실패하면 저장하지 않는다`(Review Focus 2): 422 `file.upload_incomplete`의 번역 키가 오류 메시지다.
    - `문자열 id는 다시 올리지 않고 null은 관계를 끊는다`
    - `네트워크 오류는 ra.notification.http_error로 바꾼다`
  - `file-inputs.test.tsx`
    - `FileInput은 고른 파일을 rawFile·src·title 값으로 두고 미리보기를 그린다`
    - `ImageInputPreview의 지우기는 validateFileRemoval이 거절하면 값을 남긴다`
    - `maxSize를 넘는 파일은 오류를 보이고 값에 넣지 않는다`
  - `routes.test.ts`: `files는 POST와 {id}의 GET·PATCH만 열린다`. `DELETE /files/{id}`는 405다.
  - `e2e/posts.spec.ts`: `커버 이미지를 올리면 상세에 이미지가 보인다`. 작은 PNG 버퍼를 `setInputFiles`로 넣는다. 상세의 `img` `src`가 목 스토리지 주소다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers src/admin/input src/bff`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.**
  - `pnpm --dir templates/nextjs-admin test:e2e`가 11 passed여야 한다.
  - 메시지는 `feat(nextjs-admin): FileInput·ImageInput과 presigned 업로드, 글 커버 이미지`다.

### Task 11: 리치 텍스트와 제자리 편집 (D7, R13)

**Files:**
- Create:
  - `src/admin/input/rich-text/{RichTextInput,RichTextInputToolbar,TiptapEditorContext,TiptapEditorProvider,useTiptapEditor,useEditorSelection,buttons}.tsx`. `buttons.tsx`가 툴바 버튼 9개를 낸다.
  - `src/admin/input/InPlaceEditor.tsx`
  - `src/app/rich-text.css`
- Modify: `package.json`(`@tiptap/*`), `src/app/globals.css`(`@import "./rich-text.css";`)
- Test: `src/admin/input/rich-text.test.tsx`, `src/admin/input/examples.test.tsx`, `scripts/test/rich-text-css.test.ts`

**Interfaces:**
- Consumes: Task 5 `RichTextField`의 `section.ra-rich-text`, Task 3 `raIcons`
- Produces(ra-input-rich-text 5.15.7과 같은 이름·props):
  - `RichTextInput`
    - props: `editorOptions=DefaultEditorOptions`, `toolbar=<RichTextInputToolbar/>`, 공통 입력 props
    - `useInput`의 값은 HTML 문자열이다. 편집기는 `EditorContent`이고, 바깥은 `Field` 라벨·`FieldStatus` 오류다.
  - `DefaultEditorOptions`: 확장은 `StarterKit`, `Underline`(StarterKit 3에 포함), `TextAlign`(heading·paragraph), `Image`, `TextStyle`, `Color`, `Highlight`(multicolor)다. ra와 같은 목록이다.
  - `RichTextInputToolbar`: `size="medium"`. Astryx `Toolbar label=translate("ra.tiptap.toolbar")` 안에 `LevelSelect`, `FormatButtons`, `ColorButtons`, `AlignmentButtons`, `ListButtons`, `LinkButtons`, `QuoteButtons`, `ClearButtons`, `ImageButtons`를 둔다.
  - 툴바 버튼 9개: `ToggleButtonGroup`/`ToggleButton`이다. 라벨 키는 ra와 같은 `ra.tiptap.*`다(ra-ko에 한국어를 더한다). `LevelSelect`는 `Selector`다.
  - `TiptapEditorContext`, `TiptapEditorProvider`, `useTiptapEditor()`, `useEditorSelection()`: ra와 같다.
  - `InPlaceEditor`
    - props: `source`, `mutationMode="pessimistic"`, `mutationOptions`, `cancelOnBlur=false`, `notifyOnSuccess=false`, `resource`, `showButtons=false`, `children`(기본 `<TextField source>`), `editor`(기본 `<TextInput source label={false}>`)
    - 읽기 상태에서 누르면 편집으로 바뀐다. Enter·blur에 `useUpdate`로 저장하고, Esc에 취소한다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `rich-text.test.tsx`
    - `RichTextInput은 굵게 버튼을 누르면 <strong>이 든 HTML을 저장한다`
    - `RichTextInput의 HTML을 RichTextField로 보이면 붙여 넣은 script가 없다`
    - `LevelSelect로 제목 2를 고르면 <h2>가 된다`
    - `InPlaceEditor는 눌러 편집하고 Enter에 update를 부르며 Esc면 부르지 않는다`
  - `rich-text-css.test.ts`: `rich-text.css는 토큰만 쓰고 hex·px가 없다`. 정규식 `/#[0-9a-f]{3,8}\b|\d+px/i`가 맞지 않는다. 대조로 `var(--`가 하나 이상 있다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/input scripts/test/rich-text-css.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
  - D7의 규칙으로 Tiptap 버전 하나를 골라 9개 패키지를 정확히 고정한다.
  - jsdom에 없는 Range API는 `scripts/test/dom.ts`에 stub으로 둔다.
  - `pnpm --dir templates/nextjs-admin build`도 성공해야 한다.
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): Tiptap RichTextInput과 InPlaceEditor`다.

### Task 12: 탭 폼·탭 상세·뷰 액션 (D23)

**Files:**
- Create: `src/admin/form/{TabbedForm,TabbedFormView,TabbedFormTabs,FormTab,FormTabHeader}.tsx`, `src/admin/detail/{TabbedShowLayout,TabbedShowLayoutTabs,Tab,CreateActions,EditActions,ShowActions}.tsx`
- Modify: `src/admin/detail/{CreateView,EditView,ShowView}.tsx`. 기본 actions를 새 `*Actions`로 바꾼다. `src/admin/form/Toolbar.tsx`(D23)
- Test: `src/admin/form/tabbed.test.tsx`, `src/admin/detail/actions.test.tsx`, `src/admin/form/examples.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 결정 |
| --- | --- |
| `TabbedForm`, `TabbedForm.Tab` | ra-core `Form`. `syncWithLocation=true`이면 탭 경로가 `…/<index>`이고, `tabs`·`toolbar`를 받는다. Astryx `TabList`와 `Tab href`이고, 고른 탭만 보이고 나머지는 `hidden`으로 그려 값을 지킨다 |
| `FormTab` | `label`, `path`, `icon`, `count`. 오류가 있는 탭은 `endContent`에 `StatusDot`(error)을 둔다 |
| `FormTabHeader`, `TabbedFormTabs`, `TabbedFormView` | ra 구성과 같은 분할이다 |
| `findTabsWithErrors(children, errors)` | ra와 같다 |
| `getTabbedFormTabFullPath(tab, index)` | ra와 같다 |
| `TabbedShowLayout`, `TabbedShowLayout.Tab`, `Tab` | `syncWithLocation=true`. `Tab`은 자식을 `Labeled`로 감싼다(SimpleShowLayout과 같다). `count`, `path`를 받는다 |
| `TabbedShowLayoutTabs`, `getShowLayoutTabFullPath` | ra와 같다 |
| `CreateActions` | 기본 없음(ra와 같다) |
| `EditActions` | 상세 뷰와 권한이 있으면 `ShowButton` |
| `ShowActions` | 편집 뷰와 권한이 있으면 `EditButton` |

- `Toolbar`: 자식이 없을 때만 양 끝 정렬이다. 사용자 자식은 `hAlign="start"`로 둔다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `tabbed.test.tsx`
    - `TabbedForm은 탭을 바꿔도 다른 탭의 값을 지키고 저장에 모두 넘긴다`
    - `검증 오류가 있는 탭에 오류 표시를 단다`
    - `syncWithLocation이면 두 번째 탭 경로가 /posts/1/1이다`
    - `TabbedShowLayout은 탭마다 Labeled 필드를 보인다`
  - `actions.test.tsx`
    - `EditView 기본 actions는 ShowButton이다`
    - `pessimistic Edit의 Toolbar 삭제는 Confirm 뒤에 delete를 부른다`
    - `SaveButton alwaysEnable은 바뀐 값이 없어도 켜져 있다`
    - `사용자 Toolbar 자식은 시작 정렬이다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/form src/admin/detail`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): TabbedForm·TabbedShowLayout과 뷰 기본 액션`이다.

### Task 13: 목록 확장과 필터 사이드바 (D23)

**Files:**
- Create:
  - `src/admin/list/{SimpleList,SimpleListLoading,InfiniteList,InfinitePagination,Placeholder,ListActions,PaginationActions}.tsx`
  - `src/admin/list/filter/{Filter,FilterList,FilterListItem,FilterListSection,FilterLiveSearch}.tsx`
- Modify:
  - `src/admin/list/{ListView,Pagination}.tsx`: 내부 `ListActions`와 쪽 버튼을 떼어 낸다.
  - `src/admin/list/filter/{FilterForm,FilterButton}.tsx`: `FilterFormBase`·`FilterFormInput`·`FilterButtonMenuItem`을 낸다.
  - `scripts/test/dom.ts`: `IntersectionObserver` stub
- Test: `src/admin/list/list-extras.test.tsx`, `src/admin/list/List.test.tsx`(D23 추가), `src/admin/list/examples.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 결정 |
| --- | --- |
| `SimpleList` | Astryx `List`와 `ListItem`이다 |
|  | - props: `primaryText`, `secondaryText`, `tertiaryText`, `leftAvatar`, `leftIcon`, `rightAvatar`, `rightIcon`, `rowClick`(기본 `"edit"`), `resource`, `empty` |
|  | - 텍스트 props는 문자열·함수·요소를 받는다. 문자열은 ra처럼 레코드 값 보간(`%{title}`)이다 |
|  | - 배치: `label`=primary, `description`=secondary, `endContent`=tertiary·right*, `startContent`=left*, `href`=rowClick 경로 |
| `SimpleListLoading` | `Skeleton` 행 `nbFakeLines=5`다 |
| `InfiniteList` | ra-core `InfiniteListBase` + M1 `ListView`. `pagination=<InfinitePagination/>`다 |
| `InfinitePagination` | `options`(IntersectionObserver). 끝 표시가 보이면 `fetchNextPage`이고, 다음 쪽을 읽는 동안 `Spinner`다 |
| `Placeholder` | `Skeleton` 한 줄이다 |
| `ListActions` | M1의 내부 기본 actions를 공개한다 |
| `PaginationActions` | Astryx `Pagination`의 쪽 버튼 부분이다(범위 문구 없음) |
| `Filter` | `context="form"`이면 `FilterForm`, `"button"`이면 `FilterButton`이다. `List filters={<Filter>…</Filter>}`도 받는다(ListToolbar가 두 문맥으로 그린다) |
| `FilterList`, `FilterListSection` | `label`, `icon`. `VStack` 안에 `Text type="label"`과 Astryx `List density="compact"`다 |
| `FilterListItem` | `label`, `value`, `isSelected`, `toggleFilter`. `ListItem onClick`이고, 고르면 `endContent`에 `ra:true` 아이콘, `aria-pressed`다. 기본 판정·토글은 ra와 같은 얕은 일치다 |
| `FilterLiveSearch` | `source="q"`, `label`. ra-core `FilterLiveForm` + `SearchInput`이다 |
| `FilterFormBase`, `FilterFormInput`, `FilterButtonMenuItem` | M1 FilterForm·FilterButton의 하위 부품을 공개한다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `list-extras.test.tsx`
    - `SimpleList는 primaryText 보간 문자열과 함수를 행으로 보이고 행은 편집 링크다`
    - `InfiniteList는 끝 표시가 보이면 다음 쪽을 이어 붙인다`
    - `FilterList의 항목을 누르면 필터를 켜고 다시 누르면 끈다`
    - `FilterLiveSearch는 입력하면 q 필터를 건다`
    - `Filter 요소를 filters로 주면 버튼과 폼에 같은 입력이 쓰인다`
  - `List.test.tsx`(D23)
    - `SearchInput 입력은 debounce 500ms 전에는 getList를 다시 부르지 않는다`
    - `목록 상태는 URL 쿼리와 동기화되고 URL로 열면 그 상태로 부른다`
    - `쪽 크기를 바꾸면 perPage로 다시 부르고 1쪽으로 간다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/list`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): SimpleList·InfiniteList와 필터 사이드바`다.

### Task 14: 저장한 쿼리

**Files:**
- Create: `src/admin/list/filter/{SavedQueriesList,SavedQueryFilterListItem,AddSavedQueryDialog,AddSavedQueryIconButton,RemoveSavedQueryDialog,RemoveSavedQueryIconButton}.tsx`
- Modify: `src/admin/list/filter/FilterButton.tsx`. `disableSaveQuery`(기본 false)와 저장·지우기 메뉴를 더한다.
- Test: `src/admin/list/saved-queries.test.tsx`, `src/admin/list/examples.test.tsx`

**Interfaces:**
- Consumes: ra-core `useSavedQueries(resource)`·`isValidSavedQuery`, Task 13 `FilterList`·`FilterListItem`
- Produces:
  - 저장 형식·키·비교는 ra-core 그대로다: `{ label, value: { filter, displayedFilters, sort, perPage } }`.
  - `AddSavedQueryDialog`: Astryx `Dialog`. 이름 `TextInput`과 저장 `Button`이다. 문구는 `ra.saved_queries.*`다.
  - `RemoveSavedQueryDialog`: `AlertDialog`다.
  - 두 IconButton은 `ra:savedQuery`·`ra:close`다.
  - `SavedQueriesList`: `icon`. `FilterList` 안에서 저장한 쿼리를 `SavedQueryFilterListItem`으로 보인다.
    - 현재 쿼리가 저장한 것이 아니면 "현재 쿼리 저장" 항목을 둔다.
    - 고르면 그 쿼리를 적용하고, 다시 고르면 기본 쿼리로 돌린다.
  - FilterButton 메뉴: 현재 필터가 있고 저장한 것이 아니면 `ra.saved_queries.new_label`, 저장한 쿼리면 `ra.saved_queries.remove_label`이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `현재 필터를 이름으로 저장하면 SavedQueriesList에 항목이 생기고 store에 남는다`
  - `저장한 쿼리를 고르면 filter·sort·perPage로 getList를 부른다`
  - `저장한 쿼리를 지우면 확인 뒤 목록에서 사라진다`
  - `disableSaveQuery면 FilterButton에 저장 항목이 없다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/list`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 저장한 쿼리와 FilterButton 저장 메뉴`다.

### Task 15: DataTable 확장 (D22, D23)

**Files:**
- Create:
  - `src/admin/list/datatable/{DataTableBody,DataTableHead,DataTableRow,DataTableCell,DataTableHeadCell,DataTableLoading,DataTableNumberColumn,ExpandRowButton,SelectRowCheckbox,SelectPageCheckbox,BulkActionsToolbar}.tsx`
  - `src/admin/list/datatable/{ColumnsButton,ColumnsSelector,ColumnsSelectorItem}.tsx`
- Modify: `src/admin/list/DataTable.tsx`. 위 부품으로 나누고, `DataTableColumn`을 공개 이름으로 낸다.
- Test: `src/admin/list/DataTable.test.tsx`(이어 쓴다), `src/admin/list/columns.test.tsx`, `src/admin/list/examples.test.tsx`

**Interfaces:**
- Produces:
  - `DataTable`에 더하는 props(ra 5.15.7과 같다)
    - `expand`, `expandSingle=false`, `isRowExpandable`
    - `body=DataTableBody`, `head=DataTableHead`, `foot`, `row=DataTableRow`
    - `bulkActionsToolbar=<BulkActionsToolbar/>`
    - `rowClassName`(MUI `rowSx` 대신)
    - 정적 멤버: `DataTable.Col = DataTableColumn`, `DataTable.NumberCol = DataTableNumberColumn`
  - `DataTableNumberColumn`: `locales`, `options`, `align="right"`이다. `field`는 `NumberField`다.
  - expand
    - `ExpandRowButton`: `IconButton`이고 아이콘은 `ra:expand`/`ra:collapse`, 라벨은 `ra.action.expand/close`, `aria-expanded`다.
    - 펼친 행은 다음 `TableRow`에 `TableCell colSpan`이다.
    - `expandSingle`이면 하나만 펼친다.
  - 선택
    - `SelectRowCheckbox`·`SelectPageCheckbox`는 Astryx `CheckboxInput`이고 접근 이름은 M1과 같다.
    - 칸 전체가 아니라 체크박스만 선택을 바꾼다. shift 범위 선택은 `DataTableCallbacksContext.handleToggleItem`의 event로 넘긴다.
  - `BulkActionsToolbar`: `children`, `label="ra.action.bulk_actions"`, `selectAllButton`(기본 `<SelectAllButton/>`)이다. Astryx `TableSelectionToolbar`다.
  - `DataTableLoading`: 열 수를 Fragment를 펼친 `DataTable.Col` 수로 센다.
  - 열 선택기
    - `ColumnsButton`: `storeKey`, `label="ra.action.select_columns"`. `Popover` 안에 `ColumnsSelector`(제목 `ra.action.select_columns`, 열 검색 `TextInput`, 항목 목록, 초기화)를 둔다.
    - `ColumnsSelectorItem`: 표시 `CheckboxInput`과 위·아래 `IconButton`이다(D22).
    - 저장은 ra-core `DataTableStoreContext`의 키(`hiddenColumns`, 열 순서)다. 같은 `storeKey`의 `DataTable`이 따른다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `DataTable.test.tsx`
    - `NumberCol은 숫자를 오른쪽 정렬로 서식한다`
    - `expand 행은 펼침 버튼으로 열고 닫으며 expandSingle이면 하나만 열린다`
    - `isRowExpandable이 거짓인 행은 펼침 버튼이 없다`
    - `행 선택은 체크박스로만 바뀌고 칸을 눌러도 rowClick만 돈다`(D23)
    - `머리 체크박스는 이 쪽의 선택 가능한 행만 고른다`
    - `로딩 Skeleton 열 수는 Fragment 안의 열까지 센다`(D23)
    - `body·head·row props로 부품을 바꿀 수 있다`
  - `columns.test.tsx`
    - `ColumnsButton에서 열을 숨기면 표에서 사라지고 store에 남는다`
    - `위·아래 버튼으로 열 순서를 바꾼다`
    - `초기화는 숨김과 순서를 기본으로 돌린다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/list`가 FAIL이다.
- [ ] **Step 3: 구현한다.** 나눈 뒤 `DataTable.tsx`는 400줄 아래여야 한다.
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): DataTable NumberCol·expand·열 선택기와 하위 부품`이다.

### Task 16: 환경설정 편집기 (D21)

**Files:**
- Create: `src/admin/preferences/{Configurable,Inspector,InspectorRoot,InspectorButton,FieldToggle,FieldsSelector}.tsx`, `src/admin/layout/{PageTitleConfigurable,PageTitleEditor}.tsx`, `src/admin/form/SimpleFormConfigurable.tsx`, `src/admin/list/SimpleListConfigurable.tsx`
- Modify: `src/admin/core/Admin.tsx`(`PreferencesEditorContextProvider`), `src/admin/layout/{Layout,Title}.tsx`(`<Inspector/>`, `preferenceKey`)
- Test: `src/admin/preferences/preferences.test.tsx`, `src/admin/preferences/examples.test.tsx`

**Interfaces:**
- Consumes: ra-core `usePreferencesEditor`, `usePreference`, `PreferenceKeyContextProvider`, `useSetInspectorTitle`
- Produces:
  - `Configurable`: `children`, `editor`(필수), `preferenceKey`(필수), `openButtonLabel="ra.configurable.customize"`.
    - 편집 모드가 켜지면 `Outline`으로 감싸고 `IconButton`(ra:configure)을 붙인다.
    - 누르면 `setEditor(editor)`, `setPreferenceKey(preferenceKey)`다.
  - `Inspector`: `Drawer side="end" label=translate("ra.configurable.inspector.title")`다. 편집 모드에서 열리고, 닫으면 `disable()`이다.
  - `InspectorRoot`: 현재 편집기를 그린다. 없으면 `ra.configurable.inspector.content`다.
  - `InspectorButton`: `label="ra.configurable.configureMode"`. `IconButtonWithTooltip`이고 `enable()`/`disable()`을 바꾼다.
  - `FieldToggle`: `source`, `label`, `selected`, `onToggle`, `onMove`, `index`. `CheckboxInput`과 위·아래 `IconButton`이다.
  - `FieldsSelector`: `name`, `availableName`. preference의 열 목록을 `FieldToggle`로 보인다.
  - `SimpleFormConfigurable`, `SimpleListConfigurable`, `PageTitleConfigurable`·`PageTitleEditor`: ra와 같은 preference 키와 편집기다.
  - `Title`은 `preferenceKey`가 있으면 `PageTitleConfigurable`로 그린다(M1 "없다"를 지운다).

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `InspectorButton을 누르면 편집 모드가 되고 Configurable에 편집 버튼이 생긴다`
  - `SimpleFormConfigurable에서 입력을 끄면 폼에서 사라지고 store에 남는다`
  - `PageTitleEditor로 바꾼 제목이 앱 바 제목에 보인다`
  - `Inspector를 닫으면 편집 모드가 꺼진다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/preferences`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): Configurable·Inspector 환경설정 편집기`다.

### Task 17: Datagrid 계열 (D14)

**Files:**
- Create: `src/admin/list/datagrid/{Datagrid,DatagridParts,DatagridConfigurable,SelectColumnsButton,DatagridInput,useDatagridContext}.tsx`. `DatagridParts.tsx`는 Body·Row·Cell·Header·HeaderCell·Loading과 `Pure*`를 낸다.
- Test: `src/admin/list/datagrid.test.tsx`, `src/admin/list/examples.test.tsx`

**Interfaces:**
- Consumes: Task 15 DataTable 부품, Task 16 `Configurable`·`FieldsSelector`
- Produces:
  - `Datagrid`
    - props: `children`(필드), `rowClick`, `bulkActionButtons`, `expand`, `expandSingle`, `isRowExpandable`, `isRowSelectable`, `hover=true`, `size="small"`, `empty`, `header`, `body`, `optimized`(받지만 쓰지 않는다)
    - D14의 변환으로 `DataTable`을 그린다. 자식이 `null`·`false`면 건너뛴다.
  - `useDatagridContext()`: `{ isRowExpandable, isRowSelectable, expandSingle, onToggleItem }`. DataTable 문맥에서 만든다.
  - `DatagridConfigurable`: `preferenceKey`, `omit`. `Configurable` + `FieldsSelector`다. 숨긴 열은 `preferences.<key>.omit`와 열 순서 preference를 따른다(ra와 같은 키).
  - `SelectColumnsButton`: `preferenceKey`, `label="ra.action.select_columns"`. `Popover` 안의 `FieldsSelector`이고, 같은 키의 `DatagridConfigurable`이 따른다.
  - `DatagridInput`: `choices`(ChoicesContext), `children`(필드). 선택지를 `Datagrid`로 보이고, 행 선택이 입력 값(id 배열)이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `Datagrid는 필드 자식의 label·sortable로 머리 칸을 만들고 정렬한다`
  - `Datagrid의 sortable={false} 필드는 정렬 버튼이 없다`
  - `SelectColumnsButton에서 열을 끄면 DatagridConfigurable에서 사라진다`
  - `DatagridInput은 고른 행 id를 값으로 저장한다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/list`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): DataTable 위의 Datagrid 계열과 열 선택`이다.

### Task 18: 레이아웃·앱·인증 보조 부품 (D15, D20, D23)

**Files:**
- Create:
  - `src/admin/layout/{DashboardMenuItem,MenuItemLink,ResourceMenuItem,ResourceMenuItems,SidebarToggleButton,LoadingIndicator,LoadingPage,CheckForApplicationUpdate,ApplicationUpdatedNotification,Offline,Link,KeyboardShortcut}.tsx`
  - `src/admin/layout/useMediaQuery.ts`
  - `src/admin/auth/{AuthCallback,AuthError,AuthLayout,LoginWithEmail}.tsx`
- Modify:
  - `src/admin/layout/{Menu,AppBar,Notification}.tsx`
  - `src/admin/auth/{Login,LoginForm}.tsx`: `AuthLayout`를 쓰고 `source`를 받는다.
  - `src/providers/auth.ts`(D20), `src/providers/auth.test.ts`
- Test: `src/admin/layout/layout-extras.test.tsx`, `src/admin/layout/useMediaQuery.test.tsx`, `src/admin/auth/auth-extras.test.tsx`, 같은 폴더의 `examples.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 결정 |
| --- | --- |
| `Menu` 정적 멤버 | `Menu.Item = MenuItemLink`, `Menu.DashboardItem = DashboardMenuItem`, `Menu.ResourceItem = ResourceMenuItem`, `Menu.ResourceItems = ResourceMenuItems`. `Admin dashboard`가 있으면 맨 위에 대시보드 항목을 둔다 |
| `MenuItemLink` | `to`, `primaryText`, `leftIcon`, `keyboardShortcut`, `tooltipProps`(무시). `SideNavItem`이고 단축키는 `Kbd`다 |
| `DashboardMenuItem` | `primaryText="ra.page.dashboard"`, `leftIcon=ra:dashboard`, `to="/"` |
| `SidebarToggleButton` | `useSidebarState`를 바꾸는 `IconButton`이다. 라벨은 `ra.action.open_menu/close_menu`다 |
| `LoadingIndicator` | `useLoading()`이 참이면 `Spinner`, 아니면 `RefreshIconButton`이다. `AppBar` 기본 툴바 끝에 둔다(ra와 같다) |
| `LoadingPage` | 전체 화면 `Loading`이다 |
| `CheckForApplicationUpdate` | `interval=3600000`, `url=window.location.href`, `disabled=process.env.NODE_ENV !== "production"`, `notification=<ApplicationUpdatedNotification/>`, `onNewVersionAvailable`. ra-core `useCheckForApplicationUpdate`다 |
| `ApplicationUpdatedNotification` | `ra.notification.application_update_available`와 새로고침 `Button`(`ra.action.update_application`)이다 |
| `Offline` | `variant="standard"\|"inline"`. `Banner status="warning"` 문구는 `ra.notification.offline`이다 |
| `Link` | `to`, `children`, `className`. ra-core `LinkBase`를 Astryx `Link`로 그린다 |
| `KeyboardShortcut` | `keys`. Astryx `Kbd`다 |
| `useMediaQuery` | D15 |
| `AuthLayout` | `children`, `className`. M1 `Login`의 `Center`+`Card`를 떼어 낸 것이다 |
| `AuthCallback` | ra-core `useHandleAuthCallback` 동안 `Loading`, 실패하면 `AuthError`다 |
| `AuthError` | `title="ra.page.error"`, `message="ra.message.auth_error"`. `EmptyState`와 로그인 링크다 |
| `LoginWithEmail` | `LoginForm`에서 `source="email"`이고 라벨은 `ra.auth.email`이다 |
| `Notification` | `CloseNotificationContext`로 `useCloseNotification()`이 현재 알림을 닫는다(M1 "동작하지 않는다"를 지운다) |
| authProvider | `login({ email?, username?, password })`는 `email ?? username`을 보낸다. 네트워크 오류는 `ra.notification.http_error`다(D23) |

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `layout-extras.test.tsx`
    - `dashboard가 있으면 메뉴 맨 위에 대시보드 항목이 있다`
    - `MenuItemLink는 현재 경로면 선택 상태이고 단축키를 보인다`
    - `LoadingIndicator는 요청 중이면 스피너, 아니면 새로고침 버튼이다`
    - `CheckForApplicationUpdate는 응답 해시가 바뀌면 업데이트 알림을 띄운다`
    - `useCloseNotification은 떠 있는 알림을 닫는다`
  - `useMediaQuery.test.tsx`: `useMediaQuery는 문자열과 theme.breakpoints.down("sm") 쿼리에 matchMedia 결과를 돌려주고 바뀌면 다시 그린다`. `(max-width:599.95px)`가 MUI와 같다.
  - `auth-extras.test.tsx`
    - `LoginWithEmail은 email로 login을 부른다`
    - `AuthCallback이 실패하면 AuthError를 보인다`
  - `auth.test.ts`
    - `login은 email과 username 중 있는 값을 보낸다`
    - `login 네트워크 오류는 ra.notification.http_error다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/layout src/admin/auth src/providers/auth.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 메시지는 `feat(nextjs-admin): 메뉴·로딩·업데이트 확인·인증 보조 부품과 useMediaQuery`다.

### Task 19: 추측기

**Files:**
- Create: `src/admin/guesser/{ListGuesser,ShowGuesser,EditGuesser,fieldTypes}.tsx`. `fieldTypes.tsx`가 `listFieldTypes`·`showFieldTypes`·`editFieldTypes`를 낸다.
- Test: `src/admin/guesser/guesser.test.tsx`, `src/admin/guesser/examples.test.tsx`

**Interfaces:**
- Consumes: ra-core `getElementsFromRecords`·`InferredElement`, Task 5–8의 필드·입력, M1 `DataTable`·`SimpleShowLayout`·`SimpleForm`
- Produces:
  - `ListGuesser`/`ListGuesserView`, `ShowGuesser`/`ShowGuesserView`, `EditGuesser`/`EditGuesserView`: props는 각 `List`·`Show`·`Edit`와 같다.
    - 첫 레코드들로 요소를 추측해 그린다.
    - development에서는 ra와 같이 `console.log("Guessed List:\n\n" + code)` 형식으로 쓸 코드를 한 번 출력한다. import 줄은 `from "@/admin"`이다.
  - 형 대응
    - `listFieldTypes`: `table`→`DataTable`, `string`→`DataTable.Col`. 나머지는 ra 형 이름 그대로 앞 Task의 필드에 둔다.
    - `showFieldTypes`·`editFieldTypes`도 같은 방식이다. 참조는 `ReferenceField`/`ReferenceInput`이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `ListGuesser는 레코드 키로 열을 만들고 *Id 키는 ReferenceField로 그린다`
  - `ShowGuesser·EditGuesser는 날짜·불리언·숫자를 맞는 필드·입력으로 그린다`
  - `development에서 추측한 코드를 @/admin import로 한 번 출력한다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/guesser`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 공통 마감.** 이 Task 뒤 `pendingNames`는 빈 배열이다. 메시지는 `feat(nextjs-admin): List·Show·Edit 추측기`다.

### Task 20: 실시간 `me.updated` (D12, D23, Review Focus 5)

**Files:**
- Create: `src/providers/realtime.ts`, `src/providers/realtime.test.ts`, `e2e/realtime.spec.ts`
- Modify:
  - `src/providers/auth.ts`, `src/providers/auth.test.ts`
  - `src/bff/routes.ts`, `src/bff/routes.test.ts`
  - `src/app/[[...rest]]/page.tsx`, `src/app/admin-entry.tsx`, `src/app/admin-app.tsx`
  - `e2e/targets/app.ts`: 목 `REALTIME_ALLOWED_ORIGINS`에 3101이 없을 때만 고친다.

**Interfaces:**
- Consumes: `RealtimeSocket`·`setSocketAuthentication`(`@/lib/realtime/channel`), `TestSocket`(`src/lib/realtime/test-socket.ts`), `socket.io-client`
- Produces:
  - `connectRealtime(options: { url: string; locale: () => string; fetch?: typeof fetch; io?: typeof import("socket.io-client").io; onMeUpdated: () => void; onSessionEnded: () => void }): () => void`
    - 연결: `io(url, { transports: ["websocket"], autoConnect: false, forceNew: true })`다. auth 콜백은 `POST /bff/api/realtime-tickets`(본문 `{data:{type:"realtime-tickets",attributes:{}}}`)의 `data.attributes.token`으로 `answer({ ticket })`한다.
    - 티켓 응답이 401이면 다시 연결하지 않고 `onSessionEnded()`다.
    - 그 밖의 티켓 실패와 `connect_error`는 1초 뒤 새 티켓으로 다시 연결한다. 이미 기다리는 재시도가 있으면 더 만들지 않는다.
    - 이벤트: `me.updated` → `onMeUpdated()`, `session.revoked` → `onSessionEnded()`다.
    - 돌려준 함수가 처리기를 떼고 연결을 끊는다.
  - `createAuthProvider(...)`가 내는 provider에 `invalidate(): void`를 더한다. 기억한 사용자를 지운다.
  - `checkAuth`는 401·403에서만 거절한다. 5xx·네트워크 오류면 기억한 사용자를 유지한 채 통과시키고 `console.warn`한다(D23).
  - `proxyRoutes["/realtime-tickets"] = ["POST"]`
  - `page.tsx`: `async`이고 `await connection()` 뒤 `<AdminEntry realtimeUrl={getEnv().NEXT_PUBLIC_REALTIME_URL} />`를 렌더한다.
  - `AdminApp({ realtimeUrl }: { realtimeUrl: string })`
    - 모듈 수준 `queryClient = new QueryClient()`를 `<Admin queryClient>`에 넘긴다.
    - `useEffect`에서 `connectRealtime`을 부른다.
    - `onMeUpdated`: `authProvider.invalidate(); void queryClient.invalidateQueries({ queryKey: ["auth"] })`
    - `onSessionEnded`: `authProvider.invalidate(); authProvider.checkAuth({}).catch(() => window.location.assign("/login"))`

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `realtime.test.ts`
    - `티켓을 받아 ticket으로 인증하고 me.updated에 onMeUpdated를 부른다`
    - `티켓 발급이 401이면 다시 연결하지 않고 세션 확인으로 넘긴다`(Review Focus 5): `onSessionEnded` 1번, `io` 연결 시도 1번이다.
    - `연결 거절은 1초 뒤 새 티켓으로 한 번 다시 붙는다`(Review Focus 5): 가짜 타이머로 본다. 두 번 거절이 겹쳐도 예약은 하나다.
    - `session.revoked는 onSessionEnded를 부른다`
    - `해제하면 처리기를 떼고 연결을 끊는다`
  - `auth.test.ts`
    - `invalidate 뒤 canAccess는 /bff/session을 다시 읽는다`
    - `checkAuth는 503이면 로그아웃하지 않는다`
  - `routes.test.ts`: `realtime-tickets는 POST만 열린다`
  - `e2e/realtime.spec.ts`: `역할의 권한을 빼면 화면 이동 없이 메뉴에서 사라진다`
    - 계정: `admin(request, "ko", ["admin:access","posts:create","posts:manage","users:read"])`
    - 메뉴에 "사용자"가 보이는 것을 확인한다.
    - fixture의 `seed.client.PATCH("/roles/{id}")`로 `users:read`를 뺀다.
    - 같은 페이지에서 "사용자" 항목이 사라진다(`toBeHidden`). `page.url()`은 그대로다. fixture `realtime(page)`로 인증 연결을 확인한다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers src/bff`가 FAIL이다.
- [ ] **Step 3: 구현한다.** `pnpm --dir templates/nextjs-admin build`가 성공해야 한다(page가 동적이 된다).
- [ ] **Step 4: 확인한다.**
  - 템플릿 check와 루트 `pnpm check`가 PASS다.
  - `pnpm --dir templates/nextjs-admin test:e2e`가 12 passed다.
  - `docs/architecture.md`의 "실시간 `me.updated` 반영은 M2다"를 실제 흐름으로 바꾼다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): 실시간 me.updated로 권한 다시 읽기`다.

### Task 21: users 화면과 등록 형식 (D9–D11, Review Focus 3)

**Files:**
- Create: `src/resources/users/{UserList,UserShow,UserEdit,UserCreate,choices}.tsx`, `src/resources/users/users.test.tsx`, `e2e/users.spec.ts`
- Modify:
  - `src/providers/resource.ts`: `createOnly`·`updateOnly`
  - `src/providers/data/{index,jsonapi}.ts`: create·update가 D9의 키만 보낸다.
  - `src/providers/data/data-provider.test.ts`
  - `src/resources/users/{resource.ts,index.tsx}`
  - `src/resources/{index.ts,resources.test.ts}`
  - `src/app/admin-app.tsx`(D10)
  - `src/bff/routes.ts`
  - `messages/{ko,en}.json`

**Interfaces:**
- Produces:
  - `ResourceDeclaration`에 `readonly createOnly?: readonly string[]`와 `readonly updateOnly?: readonly string[]`를 더한다.
  - `src/resources/index.ts`
    - `export const declarations = [...]`
    - `export const resources: ResourceProps[] = [...]`
    - Task 10의 임시 `{ name: "files" }`는 Task 23까지 이 배열에 남는다.
  - `usersDeclaration`
    - `sort: ["createdAt","name","email"]`
    - `filters: { q: "q", status: "status", role: "role", id: "id" }`
    - `relationships: { roles: { type: "roles", many: true }, avatar: { type: "files" } }`
    - `writable: ["roleIds"]`
    - `createOnly: ["email","password","name","locale"]`
    - `updateOnly: ["status"]`
    - `access: { list: ["users:read"], show: ["users:read"], export: ["users:read"], create: ["users:manage"], edit: ["users:manage"], delete: ["users:manage"] }`
  - `proxyRoutes`: `"/users": ["GET","POST"]`, `"/users/{id}": ["GET","PATCH","DELETE"]`
  - 화면
    - `UserList`
      - 필터: `SearchInput q alwaysOn`, `SelectInput status`(active·deactivated·deleted), `ReferenceInput source="role" reference="roles"` 안의 `SelectInput optionText="name"`
      - `DataTable rowClick="show" bulkActionButtons={false}`의 열: `name`, `email`(`EmailField`), `status`(`SelectField`), `roleIds`(`ReferenceArrayField reference="roles"`, `disableSort`), `createdAt`(`DateField`)
    - `UserShow`: `name`, `email`, `locale`, `status`, `emailVerifiedAt`(`DateField showTime`), `roleIds`, `createdAt`, `updatedAt`
    - `UserEdit`
      - `SimpleForm`: `SelectInput status`(active·deactivated), `ReferenceArrayInput roleIds reference="roles"`
      - Toolbar: `SaveButton`과 `DeleteButton mutationMode="pessimistic"`
    - `UserCreate`: `TextInput email type="email" validate={[required(), email()]}`, `PasswordInput password validate={required()}`, `TextInput name`, `SelectInput locale`(ko·en), `ReferenceArrayInput roleIds reference="roles"`
    - `users` ResourceProps: `list`·`show`·`edit`·`create`와 M1의 `recordRepresentation`
    - 문구: `resources.users.fields.{email,password,name,locale,status,role,roleIds,emailVerifiedAt,createdAt,updatedAt}`, `resources.users.status.{active,deactivated,deleted}`
    - roles는 아직 화면이 없다. `{ name: "roles", recordRepresentation: "name" }`를 `resources`에 임시로 둔다. Task 22가 바꾼다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `data-provider.test.ts`
    - `create는 writable과 createOnly만, update는 writable과 updateOnly만 보낸다`
    - `역할을 고르지 않으면 relationships.roles를 보내지 않는다`: 생략하면 계약상 member 역할이다.
  - `resources.test.ts`: 대조를 D9대로 바꾼다. POST에 `writable`+`createOnly`, PATCH에 `writable`+`updateOnly`다.
  - `users.test.tsx`(jsdom, `<Admin>` 전체를 `TestMemoryRouter`로 그린다)
    - `users:read만 있으면 목록·상세만 보이고 편집·삭제·생성 버튼이 없다`
    - `마지막 관리자 삭제가 422면 오류 문구를 보이고 행이 남는다`(Review Focus 3): dataProvider `delete`가 `HttpError("errors.user.last_admin", 422)` 같은 오류를 던진다. 실제 코드는 계약 `error-codes`에서 고른다. 확인 뒤 오류 알림이 보이고 목록에 그 행이 남는다.
  - `e2e/users.spec.ts`(권한 `["admin:access","users:read","users:manage","roles:read"]`)
    - `사용자를 만들면 상세에 역할이 보이고 그 계정으로 API 로그인이 된다`
    - `사용자를 비활성화하고 역할을 바꾸면 목록 상태와 상세 역할이 바뀐다`
    - `자기 자신은 삭제하지 못하고 오류 알림이 보인다`(Review Focus 3): 다른 사용자를 지우면 목록 상태가 "탈퇴"로 바뀐다는 대조도 둔다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers src/resources`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 확인한다.**
  - 템플릿 check와 루트 `pnpm check`가 PASS다.
  - `test:e2e`가 15 passed다.
  - `docs/architecture.md`의 리소스 절(등록 형식, createOnly·updateOnly)을 고친다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): users 관리 화면과 생성·수정 전용 쓰기 필드`다.

### Task 22: roles·permissions 화면 (D11, D18)

**Files:**
- Create:
  - `src/resources/roles/{resource.ts,RoleList,RoleShow,RoleEdit,RoleCreate,index}.tsx`, `src/resources/roles/roles.test.tsx`
  - `src/resources/permissions/{resource.ts,PermissionList,PermissionShow,index}.tsx`
  - `e2e/roles.spec.ts`
- Modify: `src/resources/index.ts`, `src/bff/routes.ts`, `messages/{ko,en}.json`

**Interfaces:**
- Produces:
  - `rolesDeclaration`
    - `sort: ["name","createdAt"]`
    - `filters: { q: "q", id: "id" }`
    - `writable: ["name","description","permissions"]`
    - `access: { list: ["roles:read"], show: ["roles:read"], export: ["roles:read"], create: ["roles:manage"], edit: ["roles:manage"], delete: ["roles:manage"] }`
  - `permissionsDeclaration`
    - `sort: ["id"]`
    - `filters: { id: "id" }`
    - `writable: []`
    - `access: { list: ["roles:read"], show: ["roles:read"] }`
  - `proxyRoutes`
    - `"/roles": ["GET","POST"]`
    - `"/roles/{id}": ["GET","PATCH","DELETE"]`
    - `"/permissions": ["GET"]`
    - `"/permissions/{id}": ["GET"]`
  - 화면
    - `RoleList`: `SearchInput q`. 열은 `name`, `description`, `isSystem`(`BooleanField`, `disableSort`), `permissions`(`ReferenceArrayField reference="permissions"`, `disableSort`), `createdAt`이다. `bulkActionButtons={false}`, `rowClick="show"`
    - `RoleShow`: `name`, `description`, `isSystem`, `permissions`다. `permissions`는 `ReferenceArrayField`이고 안은 `id`·`group`·`description` 열의 `DataTable`이다.
    - `RoleEdit`·`RoleCreate`
      - `TextInput name validate={required()}`, `TextInput description multiline`
      - `ReferenceArrayInput source="permissions" reference="permissions" perPage={100} sort={{ field: "id", order: "ASC" }}` 안의 `CheckboxGroupInput optionText="description"`, `validate={required()}`
      - Toolbar: `SaveButton`과 `WithRecord`로 `!record.isSystem`일 때만 `DeleteButton mutationMode="pessimistic"`
    - `PermissionList`: `DataTable rowClick="show"`, 열은 `id`·`group`·`description`. `PermissionShow`도 같은 필드다.
    - `recordRepresentation`: roles는 `"name"`, permissions는 `(r) => r.description ?? r.id`다.
    - 문구: `resources.roles.fields.{name,description,permissions,isSystem,createdAt}`, `resources.permissions.fields.{id,group,description}`

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `roles.test.tsx`
    - `시스템 역할은 삭제 버튼이 없다`(Review Focus 3): 대조로 일반 역할에는 있다.
    - `역할 편집에서 권한을 고르면 permissions 배열을 보낸다`
    - `roles:read만 있으면 생성·편집 버튼이 없다`
  - `e2e/roles.spec.ts`(권한 `["admin:access","roles:read","roles:manage"]`)
    - `역할을 만들고 권한을 고르면 상세에 권한 설명이 보인다`
    - `시스템 역할 상세에는 삭제 버튼이 없다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/resources`가 FAIL이다.
- [ ] **Step 3: 구현한다.** Task 21의 임시 roles 항목을 진짜 `roles`로 바꾼다.
- [ ] **Step 4: 확인한다.** 템플릿 check와 루트 `pnpm check`가 PASS다. `test:e2e`가 17 passed다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): roles·permissions 관리 화면`이다.

### Task 23: audit-logs·files 화면과 날짜 필터 (D13, Review Focus 4)

**Files:**
- Create:
  - `src/resources/audit-logs/{resource.ts,AuditLogList,AuditLogShow,choices,index}.tsx`, `src/resources/audit-logs/audit-logs.test.tsx`
  - `src/resources/files/{resource.ts,FileList,FileShow,index}.tsx`
  - `e2e/audit-logs.spec.ts`, `e2e/files.spec.ts`
- Modify:
  - `src/providers/data/jsonapi.ts`(`listQuery`의 Date), `src/providers/data/jsonapi.test.ts`
  - `src/resources/index.ts`: Task 10의 임시 files를 바꾼다.
  - `src/bff/routes.ts`, `messages/{ko,en}.json`

**Interfaces:**
- Produces:
  - `auditLogsDeclaration`
    - `name: "audit-logs"`, `sort: ["createdAt"]`
    - `filters: { actorId: "actor", action: "action", targetType: "targetType", createdFrom: "createdFrom", createdTo: "createdTo" }`
    - `relationships: { actor: { type: "users" } }`, `writable: []`
    - `access: { list: ["audit-logs:read"], show: ["audit-logs:read"], export: ["audit-logs:read"] }`
  - `filesDeclaration`
    - `sort: ["createdAt","filename","size"]`
    - `filters: { q: "q", status: "status", ownerId: "owner", id: "id" }`
    - `relationships: { owner: { type: "users" } }`, `writable: []`
    - `access: { list: ["files:read"], show: ["files:read"], export: ["files:read"] }`
  - `proxyRoutes`: `"/audit-logs": ["GET"]`, `"/audit-logs/{id}": ["GET"]`, `"/files"`에 `"GET"`을 더한다.
  - `toIsoDateTime(value: string): string | null`(`audit-logs/choices.ts`): `""`면 `null`, 아니면 `new Date(value).toISOString()`이다.
  - `listQuery`: 필터 값이 `Date`면 `toISOString()`이다. 배열 안의 Date도 같다.
  - 화면
    - `AuditLogList`
      - 필터: `ReferenceInput source="actorId" reference="users"`, `SelectInput action`(계약 enum 14개, `resources.audit-logs.action.<값>`), `SelectInput targetType`(users·roles·posts), `DateTimeInput createdFrom/createdTo parse={toIsoDateTime}`
      - 열: `createdAt`(`DateField showTime`), `action`(`SelectField`, `disableSort`), `actorId`(`ReferenceField reference="users"`, `disableSort`), 대상(`FunctionField`), `ipAddress`(`disableSort`). 대상은 `targetType`이 있으면 `/<targetType>/<targetId>/show` 링크이고, 없으면 `emptyText`다.
      - `rowClick="show"`, `bulkActionButtons={false}`
    - `AuditLogShow`: 위 필드와 `metadata`다. `metadata`는 `FunctionField`로 `CodeBlock`에 `JSON.stringify(metadata, null, 2)`를 보인다.
    - `FileList`
      - 필터: `SearchInput q`, `SelectInput status`(pending·ready), `ReferenceInput ownerId reference="users"`
      - 열: `filename`, `contentType`(`disableSort`), `size`(`NumberField options={{ style: "unit", unit: "byte", notation: "compact", unitDisplay: "narrow" }}`), `status`, `ownerId`(`ReferenceField`, `disableSort`), `createdAt`
      - `bulkActionButtons={false}`, `rowClick="show"`
    - `FileShow`
      - 위 필드와 `FileField source="meta.downloadUrl" title="filename"`이다.
      - `contentType`이 `image/`로 시작하면 `ImageField source="meta.downloadUrl"`을 `WithRecord`로 보인다.
    - 문구: 각 선언 키의 `fields`, `resources.audit-logs.action.*`, `resources.audit-logs.targetType.*`, `resources.files.status.*`
    - `recordRepresentation`: files는 `"filename"`, audit-logs는 `"action"`이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `jsonapi.test.ts`: `Date 필터 값은 toISOString으로 보낸다`(Review Focus 4)
  - `audit-logs.test.tsx`
    - `감사 로그 기간 필터는 시간대가 붙은 ISO로 보낸다`(Review Focus 4): 입력 `2026-11-01T09:00`의 요청 URL이 `filter%5BcreatedFrom%5D=`와 `Z`로 끝나는 ISO를 담는다.
    - `대상이 있으면 대상 상세 링크, 없으면 빈 문구를 보인다`
  - `e2e/audit-logs.spec.ts`(권한 `["admin:access","audit-logs:read","users:read"]`): `감사 로그는 행위 필터와 행위자 이름을 보이고 상세로 간다`. 로그인으로 생긴 `session.login_succeeded`를 거른다.
  - `e2e/files.spec.ts`(권한 `["admin:access","files:read","users:read"]`): `파일 목록은 소유자·크기를 보이고 상세에서 내려받기 링크를 준다`. 파일은 member 계정이 API로 올린다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers src/resources`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 확인한다.** 템플릿 check와 루트 `pnpm check`가 PASS다. `test:e2e`가 19 passed다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): audit-logs·files 화면과 ISO 날짜 필터`다.

### Task 24: 생성기 `gen:resource`, 레시피, skill (D16, D17)

**Files:**
- Create:
  - CLI: `scripts/gen-resource.ts`
  - 본체: `scripts/gen-resource/{AGENTS.md,CLAUDE.md,names.ts,transform.ts,contract.ts,generate.ts}`. `names.ts`·`transform.ts`는 web `templates/nextjs/scripts/gen-feature/`를 복사해 바꾼다. `CLAUDE.md`는 `@AGENTS.md` 한 줄이다.
  - 테스트: `scripts/gen-resource.test.ts`, `scripts/gen-resource/names.test.ts`, `scripts/gen-resource/contract.test.ts`
  - 문서: `docs/recipes/add-resource.md`, `docs/recipes/add-component.md`
  - skill: `.claude/skills/add-resource/SKILL.md`, `.claude/skills/add-component/SKILL.md`
- Modify:
  - `package.json`: `"gen:resource": "tsx scripts/gen-resource.ts"`
  - 골든 표시: `src/resources/posts/*.tsx`·`resource.ts`에 `gen:resource:` 표시 주석
  - `AGENTS.md`(템플릿): 명령 표·규칙
  - 루트 `AGENTS.md`: 명령 표에 `pnpm --dir templates/nextjs-admin gen:resource <이름>` 행
  - `.claude/settings.json`: 이미 있는 `gen:resource` 권한을 그대로 둔다. 확인만 한다.

**Interfaces:**
- Produces:
  - `generateResource(root: string, name: string, singular?: string): Promise<{ names: Names; paths: string[]; review: string[] }>`
  - `GenerateError`
  - `declarationFromContract(contract: OpenApi, name: string): { sort; filters; relationships; writable; createOnly; updateOnly; access; routes: Record<string, Method[]> }`(`contract.ts`). 규칙은 아래와 같다.
    - `sort`: `x-jsonapi-sort`
    - `filters`: 각 `filter[x]`에 대해, x가 to-one 관계 이름이면 키는 `<x>Id`, 아니면 `x`다. 값은 x다.
    - `relationships`: 응답 리소스 스키마의 `relationships`다. 스키마가 배열 `data`면 `many: true`다.
    - `writable`: POST와 PATCH 둘 다에 있는 키다. `createOnly`/`updateOnly`는 한쪽에만 있는 키다. 관계는 `relationKey`로 바꾼다.
    - `access`: list·show·export는 GET 목록, create는 POST, edit는 PATCH, delete는 DELETE의 `x-permission`이다. 없으면 `[]`다.
    - `routes`: `/api/v1/<name>`과 `/api/v1/<name>/{id}`에 있는 메서드다.
  - 거절(오류 1)
    - 이름 규칙 위반
    - 계약에 `GET /api/v1/<name>`이 없다
    - `src/resources/<name>`이 이미 있다
    - `declarations`나 `proxyRoutes`에 이미 있다
    - 메시지 `resources.<name>`이 이미 있다
    - 모두 확인한 뒤에 쓰고, 거절할 때는 아무것도 쓰지 않는다.
  - 출력: 만든 경로, 골든의 `고칠 곳` 목록, 다음 일이다. 다음 일은 화면 필드를 계약 속성으로 바꾸기, 문구 검토, `pnpm check`·`build`·`test:e2e`다.
  - 레시피 `add-resource.md`의 순서
    1. 계약 확장(`change-contract.md`)과 `pnpm gen`
    2. `pnpm gen:resource <이름>`
    3. 선언 검토(권한)
    4. 화면 필드
    5. ko/en
    6. 테스트·E2E
  - 레시피 `add-component.md`
    - 대상과 1:1 목록: parity JSON에 있는지 본다.
    - 원본 읽기: `gh api` 소스·문서
    - `pnpm exec astryx component`로 props를 본다.
    - 진입점 export, 문서 예제 테스트, "MUI와 다른 점"
  - skill 두 개는 web `add-feature` SKILL과 같은 모양이다: frontmatter `name`·`description`, 레시피 읽기, 명령, 확인 순서.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `names.test.ts`: web 테스트를 옮긴다. 예약어는 `admin`, `bff`, `login`, `session`이다.
  - `contract.test.ts`
    - `posts 계약에서 M1 선언과 같은 정렬·필터·쓰기 필드를 만든다`: `authorId`·`coverImageId` 키
    - `users 계약에서 createOnly·updateOnly를 나눈다`
    - `x-permission으로 access를 만든다`
  - `gen-resource.test.ts`(임시 사본, web `gen-feature.test.ts`와 같은 방식, 환경 파일을 복사하지 않는다)
    - `계약에 없는 이름은 아무것도 쓰지 않고 거절한다`
    - `이미 있는 리소스는 거절한다`
    - `sessions를 만들면 선언·화면·등록·문구가 생기고 사본의 tsc·eslint·vitest src/resources가 통과한다`: 계약에는 있지만 화면이 없는 `GET /sessions`로 확인한다. `--singular session`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run scripts/gen-resource.test.ts scripts/gen-resource`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
  - 골든에 표시를 단다. 예: `resource.ts`의 `access` 줄에 `// gen:resource: 고칠 곳 — 권한 코드를 확인한다`.
  - 레시피·skill·AGENTS 행을 쓴다. 템플릿 AGENTS.md의 의미 있는 줄은 200줄 이하다.
- [ ] **Step 4: 확인한다.**
  - 템플릿 check와 루트 `pnpm check`가 PASS다. `check:templates`가 레시피·skill 구조를 통과해야 한다.
  - 실제 템플릿에서 `pnpm --dir templates/nextjs-admin gen:resource posts`가 오류 1과 "이미 있다"를 출력한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): 계약 기반 gen:resource 생성기와 레시피·skill`이다.

### Task 25: 1:1 마감·문서·최종 검사

**Files:**
- Modify:
  - `src/admin/parity/parity.test.ts`: `pendingNames`를 지운다. 모든 목록 이름이 진입점에 있어야 한다.
  - `docs/architecture.md`
    - "아직 없음(M2)" 문구를 지운다.
    - Task 3–19 절이 "MUI와 다른 점"에 모두 있는지 맞춘다.
    - 리소스 6개와 권한 표를 넣는다.
  - `AGENTS.md`(템플릿): 구조 표에 `src/admin/parity`, 리소스 6개. 명령 표의 E2E 19개
  - `e2e/AGENTS.md`: 테스트 19개 목록과 계정 권한
  - `README.md`(템플릿): 리소스 목록
  - `docs/stack.md`: lucide·dompurify·Tiptap 버전과 이유
  - 루트 `AGENTS.md`: 명령 표의 admin `test:e2e` 설명을 "인증·글·사용자·역할·감사 로그·파일·실시간 Chromium E2E 19개"로 바꾼다.
  - `e2e/*.spec.ts`: "다음 페이지로 이동"·"한국어" 같은 하드코딩 문구를 `translator`나 Astryx 한국어 모듈 값으로 바꾼다(D23).

- [ ] **Step 1: `pendingNames`를 지우고 parity 테스트를 돌린다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/parity`가 PASS다.
- [ ] **Step 2: 문서를 고친다.**
- [ ] **Step 3: Astryx 진단을 돌린다.**
  - `pnpm --dir templates/nextjs-admin build` 뒤 `pnpm --dir templates/nextjs-admin exec astryx doctor --built .`이 종료 코드 0이어야 한다.
  - M1의 경고 세 종류(theme 증명, className 전달, 테스트 원시 요소) 밖의 새 경고가 나오면 그 화면 코드를 고친다.
  - `section.ra-rich-text`가 경고되면 D7 예외로 보고에 적는다.
- [ ] **Step 4: 전체를 확인한다.**
  1. `pnpm check`가 성공 한 줄이다.
  2. `pnpm --dir templates/nextjs-admin check`가 성공 한 줄이다.
  3. `pnpm --dir templates/nextjs-admin test:e2e`가 19 passed다.
  4. `pnpm --dir templates/nextjs check`와 `pnpm --dir templates/nextjs test:e2e`가 그대로 통과한다. 포트 3100이 다른 프로세스에 잡혀 있으면 그 사실을 보고하고 PR CI `nextjs` 작업에 맡긴다.
  5. `pnpm tool actionlint`가 통과한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `docs(nextjs-admin): 1:1 목록 마감과 M2 화면·부품 문서`다.
- [ ] **Step 6: 사본을 확인한다.** 커밋 뒤 `pnpm sync`를 돌리고 `git status --short`가 빈 출력이어야 한다(§9.2).

---

## 부록 A: 1:1 목록 (react-admin 5.15.7)

### A1. `components` (130)

Reference.md의 Enterprise 아님 131개에서 `FilterValue`를 뺐다(D2).

`Admin` `AppBar` `ArrayField` `ArrayInput` `Authenticated` `AutocompleteArrayInput` `AutocompleteInput` `BooleanField` `BooleanInput` `BulkDeleteButton` `BulkExportButton` `BulkUpdateButton` `CanAccess` `CheckForApplicationUpdate` `CheckboxGroupInput` `ChipField` `CloneButton` `Confirm` `Count` `Create` `CreateButton` `CustomRoutes` `DashboardMenuItem` `DataTable` `DataTableBody` `DataTableHead` `DataTableRow` `Datagrid` `DateField` `DateInput` `DateTimeInput` `DeleteButton` `Edit` `EditButton` `EditGuesser` `EmailField` `Empty` `FileField` `FileInput` `Filter` `FilterButton` `FilterForm` `FilterList` `FilterListItem` `FilterListSection` `FilterLiveForm` `FilterLiveSearch` `Form` `FormDataConsumer` `FormTab` `FunctionField` `ImageField` `ImageInput` `ImageInputPreview` `InPlaceEditor` `InfiniteList` `InfinitePagination` `InspectorButton` `Labeled` `Layout` `List` `ListBase` `ListButton` `ListGuesser` `LocalesMenuButton` `Login` `LoginForm` `LoginWithEmail` `Logout` `Menu` `Notification` `NullableBooleanInput` `NumberField` `NumberInput` `Pagination` `PasswordInput` `RadioButtonGroupInput` `RecordField` `RecordRepresentation` `RecordsIterator` `ReferenceArrayField` `ReferenceArrayInput` `ReferenceField` `ReferenceInput` `ReferenceManyCount` `ReferenceManyField` `ReferenceOneField` `Resource` `RichTextField` `RichTextInput` `SaveButton` `SavedQueriesList` `SearchInput` `SelectAllButton` `SelectArrayInput` `SelectColumnsButton` `SelectField` `SelectInput` `Show` `ShowButton` `ShowGuesser` `Sidebar` `SimpleForm` `SimpleFormIterator` `SimpleList` `SimpleShowLayout` `SingleFieldList` `SortButton` `Tab` `TabbedForm` `TabbedShowLayout` `TextArrayField` `TextArrayInput` `TextField` `TextInput` `TimeInput` `Title` `TitlePortal` `ToggleThemeButton` `Toolbar` `TranslatableFields` `TranslatableInputs` `Translate` `UpdateButton` `UrlField` `UserMenu` `WithListContext` `WithPermissions` `WithRecord` `WrapperField`

### A2. `hooks` (60)

Reference.md의 Hooks 절에서 Enterprise가 아닌 것이다.

`useAuthProvider` `useAuthState` `useAuthenticated` `useCanAccess` `useCanAccessCallback` `useCanAccessResources` `useChoicesContext` `useCreate` `useCreateContext` `useCreateController` `useDataProvider` `useDelete` `useDeleteMany` `useEditContext` `useEditController` `useFieldValue` `useGetIdentity` `useGetList` `useGetMany` `useGetManyAggregate` `useGetManyReference` `useGetOne` `useGetPermissions` `useGetRecordId` `useGetRecordRepresentation` `useInfiniteGetList` `useInput` `useList` `useListContext` `useListController` `useLocaleState` `useLogin` `useLogout` `useMediaQuery` `useNotify` `usePermissions` `usePreference` `useRecordContext` `useRecordFromLocation` `useRedirect` `useReference` `useRefresh` `useRegisterMutationMiddleware` `useRemoveFromStore` `useRequireAccess` `useResetStore` `useSaveContext` `useShowContext` `useShowController` `useStore` `useStoreContext` `useTheme` `useTranslate` `useUnique` `useUnselect` `useUnselectAll` `useUpdate` `useUpdateMany` `useWarnWhenUnsavedChanges` `withLifecycleCallbacks`

### A3. `exports` (135)

ra-ui-materialui 자체 값 export 234개와 ra-input-rich-text 16개를 합쳤다. 그중 A1·A2에 있는 것은 뺐다. ra-ui-materialui가 ra-core에서 다시 내보내는 19개는 `export * from "ra-core"`가 낸다.

`AccessDenied` `AddItemButton` `AddSavedQueryDialog` `AddSavedQueryIconButton` `AdminContext` `AdminUI` `AlignmentButtons` `ApplicationUpdatedNotification` `AuthCallback` `AuthError` `AuthLayout` `AuthenticationError` `BulkActionsToolbar` `BulkDeleteWithConfirmButton` `BulkDeleteWithUndoButton` `BulkUpdateWithConfirmButton` `BulkUpdateWithUndoButton` `Button` `ClearButtons` `ColorButtons` `ColumnsButton` `ColumnsSelector` `ColumnsSelectorItem` `Configurable` `CreateActions` `CreateView` `DataTableCell` `DataTableColumn` `DataTableHeadCell` `DataTableLoading` `DataTableNumberColumn` `DatagridBody` `DatagridCell` `DatagridConfigurable` `DatagridHeader` `DatagridHeaderCell` `DatagridInput` `DatagridLoading` `DatagridRow` `DefaultEditorOptions` `DeleteWithConfirmButton` `DeleteWithUndoButton` `EditActions` `EditGuesserView` `EditView` `Error` `ExpandRowButton` `ExportButton` `FieldToggle` `FieldsSelector` `FilterButtonMenuItem` `FilterFormBase` `FilterFormInput` `FormTabHeader` `FormatButtons` `IconButtonWithTooltip` `ImageButtons` `InputHelperText` `Inspector` `InspectorRoot` `KeyboardShortcut` `LevelSelect` `LinearProgress` `Link` `LinkButtons` `ListActions` `ListButtons` `ListGuesserView` `ListNoResults` `ListToolbar` `ListView` `Loading` `LoadingIndicator` `LoadingInput` `LoadingPage` `MenuItemLink` `NotFound` `Offline` `PageTitleConfigurable` `PageTitleEditor` `PaginationActions` `Placeholder` `PrevNextButtons` `PureDatagridBody` `PureDatagridRow` `QuoteButtons` `ReOrderButtons` `ReferenceArrayFieldView` `ReferenceError` `ReferenceFieldView` `RefreshButton` `RefreshIconButton` `RemoveItemButton` `RemoveSavedQueryDialog` `RemoveSavedQueryIconButton` `ResettableTextField` `ResourceMenuItem` `ResourceMenuItems` `RichTextInputToolbar` `SavedQueryFilterListItem` `SelectPageCheckbox` `SelectRowCheckbox` `ShowActions` `ShowGuesserView` `ShowView` `SidebarToggleButton` `SimpleFormConfigurable` `SimpleFormIteratorItem` `SimpleListConfigurable` `SimpleListLoading` `SkipNavigationButton` `TabbedFormTabs` `TabbedFormView` `TabbedShowLayoutTabs` `TiptapEditorContext` `TiptapEditorProvider` `TopToolbar` `TranslatableFieldsTab` `TranslatableFieldsTabContent` `TranslatableInputsTab` `TranslatableInputsTabContent` `TranslatableInputsTabs` `UpdateWithConfirmButton` `UpdateWithUndoButton` `editFieldTypes` `findTabsWithErrors` `getShowLayoutTabFullPath` `getTabbedFormTabFullPath` `listFieldTypes` `removeTags` `showFieldTypes` `useDatagridContext` `useEditorSelection` `useSidebarState` `useTiptapEditor`

### A4. `excluded` (98)

| 이유(JSON 값) | 이름 |
| --- | --- |
| `Enterprise Edition 컴포넌트(@react-admin/ra-form-layout)` | `FilterValue` |
| `MUI styled 클래스 이름 객체` | `AccessDeniedClasses` `AppBarClasses` `ArrayInputClasses` `AuthErrorClasses` `AuthLayoutClasses` `AuthenticationErrorClasses` `AutocompleteInputClasses` `BulkActionsToolbarClasses` `CardContentInnerClasses` `CheckboxGroupInputClasses` `ConfigurableClasses` `ConfirmClasses` `CreateButtonClasses` `CreateClasses` `DataTableClasses` `DatagridClasses` `DatagridHeaderCellClasses` `EditButtonClasses` `EditClasses` `EmptyClasses` `ErrorClasses` `FileInputClasses` `FilterClasses` `FilterFormClasses` `FilterFormInputClasses` `FilterListItemClasses` `ImageFieldClasses` `InspectorClasses` `LabeledClasses` `LayoutClasses` `LinkClasses` `ListClasses` `LoadingClasses` `LoadingIndicatorClasses` `LocalesMenuButtonClasses` `LoginClasses` `LoginFormClasses` `LogoutClasses` `MenuClasses` `MenuItemLinkClasses` `NotFoundClasses` `NotificationClasses` `NullableBooleanInputClasses` `OfflineClasses` `PrevNextButtonClasses` `RadioButtonGroupInputClasses` `RecordFieldClasses` `ReferenceArrayFieldClasses` `ReferenceFieldClasses` `ReferenceManyCountClasses` `ResettableTextFieldClasses` `SavedQueriesListClasses` `SavedQueryFilterListItemClasses` `SelectArrayInputClasses` `ShowClasses` `SidebarClasses` `SidebarToggleButtonClasses` `SimpleFormIteratorClasses` `SimpleListClasses` `SimpleListLoadingClasses` `SimpleShowLayoutClasses` `SingleFieldListClasses` `TabClasses` `TabbedFormClasses` `TabbedShowLayoutClasses` `ToolbarClasses` `TranslatableInputsClasses` `TranslatableInputsTabClasses` `TranslatableInputsTabContentClasses` `TranslatableInputsTabsClasses` `UserMenuClasses` |
| `MUI 테마 객체` | `bwDarkTheme` `bwLightTheme` `defaultDarkTheme` `defaultLightTheme` `defaultTheme` `houseDarkTheme` `houseLightTheme` `nanoDarkTheme` `nanoLightTheme` `radiantDarkTheme` `radiantLightTheme` |
| `MUI 테마 문맥. Astryx 테마는 Admin theme과 useTheme이 맡는다` | `ThemeProvider` `ThemesContext` `useThemesContext` |
| `MUI sx 문맥. className을 쓴다` | `DataTableRowSxContext` `useDataTableRowSxContext` |
| `MUI styled 루트·접두사·스타일 객체` | `DataTableRoot` `DatagridRoot` `DatagridPrefix` `SimpleFormIteratorPrefix` `ResettableTextFieldStyles` `CardContentInner` |
| `MUI Drawer 폭 상수. Astryx SideNav가 폭을 정한다` | `DRAWER_WIDTH` `CLOSED_DRAWER_WIDTH` |
| `MUI createTheme 기반 테스트 도구` | `DeviceTestWrapper` |
| `MUI Slide·useScrollTrigger 래퍼. Astryx TopNav가 위치를 맡는다` | `HideOnScroll` |

## 부록 B: Task별 이름

`pendingNames`는 Task 3–19 줄을 합친 194개다. "문서 예제"는 그 Task가 D4 테스트를 둘 A1 이름이다.

| Task | 이름 | 문서 예제 |
| --- | --- | --- |
| 2 | (새 이름 없음) | `Admin` `AppBar` `Authenticated` `BulkDeleteButton` `CanAccess` `Confirm` `Create` `CreateButton` `CustomRoutes` `DataTable` `DateField` `DeleteButton` `Edit` `EditButton` `Empty` `FilterButton` `FilterForm` `FilterLiveForm` `Form` `FormDataConsumer` `Labeled` `Layout` `List` `ListBase` `ListButton` `LocalesMenuButton` `Login` `LoginForm` `Logout` `Menu` `Notification` `Pagination` `RecordRepresentation` `RecordsIterator` `ReferenceField` `Resource` `SaveButton` `SearchInput` `SelectField` `SelectInput` `Show` `ShowButton` `Sidebar` `SimpleForm` `SimpleShowLayout` `TextField` `TextInput` `Title` `TitlePortal` `ToggleThemeButton` `Toolbar` `Translate` `UserMenu` `WithListContext` `WithPermissions` `WithRecord` |
| 3 | `Button` `IconButtonWithTooltip` `RefreshButton` `RefreshIconButton` `CloneButton` `SkipNavigationButton` `PrevNextButtons` `SortButton` `SelectAllButton` | `CloneButton` `SelectAllButton` `SortButton` |
| 4 | `UpdateButton` `UpdateWithConfirmButton` `UpdateWithUndoButton` `BulkUpdateButton` `BulkUpdateWithConfirmButton` `BulkUpdateWithUndoButton` `BulkExportButton` `DeleteWithConfirmButton` `DeleteWithUndoButton` `BulkDeleteWithConfirmButton` `BulkDeleteWithUndoButton` | `BulkExportButton` `BulkUpdateButton` `UpdateButton` |
| 5 | `BooleanField` `ChipField` `EmailField` `NumberField` `UrlField` `FunctionField` `WrapperField` `TextArrayField` `RecordField` `RichTextField` `removeTags` `FileField` `ImageField` `LinearProgress` | `BooleanField` `ChipField` `EmailField` `FileField` `FunctionField` `ImageField` `NumberField` `RecordField` `RichTextField` `TextArrayField` `UrlField` `WrapperField` |
| 6 | `ArrayField` `SingleFieldList` `ReferenceArrayField` `ReferenceArrayFieldView` `ReferenceFieldView` `ReferenceManyField` `ReferenceManyCount` `ReferenceOneField` `Count` `TranslatableFields` `TranslatableFieldsTab` `TranslatableFieldsTabContent` | `ArrayField` `Count` `ReferenceArrayField` `ReferenceManyCount` `ReferenceManyField` `ReferenceOneField` `SingleFieldList` `TranslatableFields` |
| 7 | `BooleanInput` `NullableBooleanInput` `NumberInput` `PasswordInput` `DateInput` `DateTimeInput` `TimeInput` `RadioButtonGroupInput` `CheckboxGroupInput` `SelectArrayInput` `TextArrayInput` `InputHelperText` `LoadingInput` `ResettableTextField` | `BooleanInput` `CheckboxGroupInput` `DateInput` `DateTimeInput` `NullableBooleanInput` `NumberInput` `PasswordInput` `RadioButtonGroupInput` `SelectArrayInput` `TextArrayInput` `TimeInput` |
| 8 | `AutocompleteInput` `AutocompleteArrayInput` `ReferenceInput` `ReferenceArrayInput` `ReferenceError` | `AutocompleteArrayInput` `AutocompleteInput` `ReferenceArrayInput` `ReferenceInput` |
| 9 | `ArrayInput` `SimpleFormIterator` `SimpleFormIteratorItem` `AddItemButton` `RemoveItemButton` `ReOrderButtons` `TranslatableInputs` `TranslatableInputsTab` `TranslatableInputsTabs` `TranslatableInputsTabContent` | `ArrayInput` `SimpleFormIterator` `TranslatableInputs` |
| 10 | `FileInput` `ImageInput` `ImageInputPreview` | `FileInput` `ImageInput` `ImageInputPreview` |
| 11 | `RichTextInput` `RichTextInputToolbar` `DefaultEditorOptions` `TiptapEditorContext` `TiptapEditorProvider` `useTiptapEditor` `useEditorSelection` `FormatButtons` `ListButtons` `AlignmentButtons` `LinkButtons` `QuoteButtons` `ClearButtons` `LevelSelect` `ImageButtons` `ColorButtons` `InPlaceEditor` | `InPlaceEditor` `RichTextInput` |
| 12 | `TabbedForm` `FormTab` `FormTabHeader` `TabbedFormTabs` `TabbedFormView` `findTabsWithErrors` `getTabbedFormTabFullPath` `TabbedShowLayout` `Tab` `TabbedShowLayoutTabs` `getShowLayoutTabFullPath` `CreateActions` `EditActions` `ShowActions` | `FormTab` `Tab` `TabbedForm` `TabbedShowLayout` |
| 13 | `SimpleList` `SimpleListLoading` `InfiniteList` `InfinitePagination` `Placeholder` `ListActions` `PaginationActions` `Filter` `FilterList` `FilterListItem` `FilterListSection` `FilterLiveSearch` `FilterButtonMenuItem` `FilterFormBase` `FilterFormInput` | `Filter` `FilterList` `FilterListItem` `FilterListSection` `FilterLiveSearch` `InfiniteList` `InfinitePagination` `SimpleList` |
| 14 | `SavedQueriesList` `SavedQueryFilterListItem` `AddSavedQueryDialog` `AddSavedQueryIconButton` `RemoveSavedQueryDialog` `RemoveSavedQueryIconButton` | `SavedQueriesList` |
| 15 | `DataTableBody` `DataTableHead` `DataTableRow` `DataTableCell` `DataTableHeadCell` `DataTableLoading` `DataTableColumn` `DataTableNumberColumn` `ExpandRowButton` `ColumnsButton` `ColumnsSelector` `ColumnsSelectorItem` `SelectPageCheckbox` `SelectRowCheckbox` `BulkActionsToolbar` | `DataTableBody` `DataTableHead` `DataTableRow` |
| 16 | `Configurable` `FieldToggle` `FieldsSelector` `Inspector` `InspectorButton` `InspectorRoot` `PageTitleConfigurable` `PageTitleEditor` `SimpleFormConfigurable` `SimpleListConfigurable` | `InspectorButton` |
| 17 | `Datagrid` `DatagridBody` `DatagridCell` `DatagridHeader` `DatagridHeaderCell` `DatagridLoading` `DatagridRow` `PureDatagridBody` `PureDatagridRow` `useDatagridContext` `SelectColumnsButton` `DatagridInput` `DatagridConfigurable` | `Datagrid` `SelectColumnsButton` |
| 18 | `DashboardMenuItem` `MenuItemLink` `ResourceMenuItem` `ResourceMenuItems` `SidebarToggleButton` `LoadingIndicator` `LoadingPage` `CheckForApplicationUpdate` `ApplicationUpdatedNotification` `Offline` `Link` `KeyboardShortcut` `useMediaQuery` `AuthCallback` `AuthError` `AuthLayout` `LoginWithEmail` | `CheckForApplicationUpdate` `DashboardMenuItem` `LoginWithEmail` |
| 19 | `EditGuesser` `EditGuesserView` `ListGuesser` `ListGuesserView` `ShowGuesser` `ShowGuesserView` `editFieldTypes` `listFieldTypes` `showFieldTypes` | `EditGuesser` `ListGuesser` `ShowGuesser` |
