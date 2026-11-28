# 관리 BFF와 화면층

## 요청 흐름

```text
브라우저(ra-core + @/admin)
  ├─ /bff/session      GET 현재 계정 · POST 로그인 · DELETE 로그아웃
  └─ /bff/api/<경로>   허용 목록의 계약 경로만
        ↓ src/proxy.ts가 먼저 세션을 갱신한다
Next 서버(src/bff) ── Authorization: Bearer <accessToken> ──→ API_BASE_URL
```

- 브라우저는 백엔드 API를 직접 부르지 않는다. ra-core의 dataProvider(`src/providers/data`)는 JSON:API 문서를 `/bff/api/*`로, authProvider(`src/providers/auth.ts`)는 로그인·로그아웃·현재 계정을 `/bff/session`으로 보낸다.
- `/bff/api/[...path]`는 `src/bff/routes.ts`의 `proxyRoutes`에 있는 경로·메서드만 전달한다. 목록 밖 경로는 404, 메서드는 405와 `Allow`다. 점 구간·`%`·빈 구간은 404다. M1은 `/posts`(GET·POST), `/posts/{id}`(GET·PATCH·DELETE), `/users`(GET), `/users/{id}`(GET)만 연다. M2 Task 10이 업로드용 `/files`(POST)·`/files/{id}`(GET·PATCH)를, Task 21이 `/users`(GET·POST)·`/users/{id}`(GET·PATCH·DELETE)와 역할 참조용 `/roles`(GET)를 더한다. Task 22가 `/roles`(GET·POST)·`/roles/{id}`(GET·PATCH·DELETE)와 읽기 전용 `/permissions`·`/permissions/{id}`(GET)로 넓힌다. Task 23이 읽기 전용 `/audit-logs`·`/audit-logs/{id}`(GET)와 파일 목록 `/files`(GET)를 더한다.
- 전달할 때 헤더를 새로 만든다. 브라우저의 Cookie·Authorization·전달 헤더는 옮기지 않는다. `Accept-Language`는 첫 태그가 `en`으로 시작하면 `en`, 아니면 `ko`로 정해 넘기고(`src/bff/locale.ts`) `traceparent`를 새로 붙인다. 응답은 `Content-Type`·`Retry-After`·`Location`만 돌려주고 `Cache-Control: no-store`를 단다.
- 파일 업로드는 dataProvider의 `create`·`update`·`updateMany`가 맡는다(`src/providers/data/upload.ts`). `type: "files"`인 to-one 관계 값이 `{ rawFile }`이면 `POST /bff/api/files` → `meta.upload.url`에 브라우저가 직접 `PUT`(헤더 그대로, 쿠키 없음) → `PATCH /bff/api/files/{id}`(`status: "ready"`) 뒤 그 id로 바꾼다. 어느 단계든 실패하면 리소스 요청을 보내지 않고 `HttpError`를 던진다. 문구는 dataProvider와 같은 `toHttpError`로 번역하고 `meta.params`(예: `file.too_large`의 `max`)를 채운다. files 필드 오류는 리소스 폼 필드가 아니라 `body`에 싣지 않는다. 스토리지 PUT의 401·403(서명 만료 등)은 세션과 무관하므로 상태 0으로 바꿔 `checkError`가 로그아웃하지 않게 한다. 여러 파일 관계(`many`)의 새 파일은 보내지 않고 오류를 던진다(D8은 to-one만 올린다). 리소스 `meta`는 `record.meta`로 남아 화면이 `meta.downloadUrl`을 쓴다.
- §7.4 예외: `files` 선언은 id 필터가 없다. 계약 `filter[id]`가 `files:read`를 요구하므로 커버 참조의 `getMany`는 `/files/{id}`를 병렬로 부른다. `/files/{id}`는 소유자·`files:read`·참조 리소스 독자에게 열린다(G4).
- 날짜 필터(D13): `listQuery`는 `Date` 필터 값(배열 안 포함)을 `toISOString()`으로 보낸다. ra `DateTimeInput`은 시간대 없는 `YYYY-MM-DDTHH:mm`을 내므로 audit-logs 기간 필터는 `parse={toIsoDateTime}`(`src/resources/audit-logs/choices.ts`)으로 브라우저 시간대의 UTC ISO(`…Z`)를 만든다. 계약 `filter[createdFrom/To]`는 `date-time`이다.
- `meta.downloadUrl`은 ready 파일에만 있는 짧은 수명의 서명 URL이고 audit-logs `metadata`는 보안 기록이다. 둘 다 화면에만 보이며 로그·알림에 싣지 않는다.
- fetch의 네트워크 오류(`TypeError`)는 `HttpError("ra.notification.http_error", 0)`이다.
- 백엔드에 닿지 못하면 503 오류 문서다. 백엔드 오류 응답은 상태와 본문을 그대로 돌려준다.
- BFF의 API 요청은 기본적으로 BFF 주소에서 나간다. 신뢰 ingress의 단일 주소를 넘기려면 [클라이언트 주소 배포](recipes/client-address.md)를 따른다.

## 세션·갱신·CSRF

- 토큰은 JWE 세션 쿠키에만 둔다. 이름은 개발 `admin-session`, 운영 `__Host-admin-session`이다. 쿠키는 httpOnly·SameSite=Lax·host-only라 페이지 스크립트가 읽지 못한다.
- 로그인(`POST /bff/session`)
  1. 비밀번호 grant로 `POST /sessions`를 부른다.
  2. 발급 토큰으로 `/me`를 읽는다.
  3. `admin:access`가 없으면 그 세션을 백엔드에서 폐기하고 403을 준다. 쿠키는 쓰지 않는다. 화면은 `auth.noAdminAccess`를 보인다.
  4. `/me`를 읽지 못해도 세션을 폐기한다.
- 현재 계정(`GET /bff/session`)은 요청마다 `/me`를 읽는다. 관리 권한을 잃었으면 세션을 폐기하고 쿠키를 지운 뒤 403이다. ra-core `checkAuth`가 화면을 옮길 때마다 부르므로 권한 변경은 다음 이동에서도 반영된다. `checkAuth`는 401·403에서만 거절해 로그아웃시키고, 5xx·네트워크 오류는 기억한 사용자를 유지한 채 통과시키고 `console.warn`해 잠깐의 백엔드 중단에 관리자를 내보내거나 `/access-denied`로 보내지 않는다.
- 실시간(D12): `page.tsx`가 요청 때(`await connection()`) `NEXT_PUBLIC_REALTIME_URL`을 읽어 `AdminApp`에 넘긴다. 인증된 화면의 `Layout`(`admin-app.tsx`의 `RealtimeLayout`)만 `src/providers/realtime.ts`의 `connectRealtime`으로 붙으므로 로그인 화면은 티켓을 요청하지 않는다. socket.io의 auth 콜백이 연결마다 `POST /bff/api/realtime-tickets`로 1회용 티켓을 받아 `{ ticket }`으로 인증한다. 브라우저는 access token을 모른다.
  - `me.updated`: `authProvider.invalidate()`로 기억한 사용자를 지우고 `queryClient.invalidateQueries({ queryKey: ["auth"] })`로 `canAccess`·`getIdentity`·`checkAuth`를 다시 돌린다. 역할에서 권한을 빼면 화면 이동 없이 메뉴·버튼이 사라진다.
  - `session.revoked`나 티켓 401: `checkAuth({})`가 거절하면 `/login`으로 간다. 이벤트는 사용자 룸 전체에 오므로 다른 세션의 폐기면 `checkAuth`가 통과해 그대로 남는다. 티켓 401이면 다시 연결하지 않는다.
  - 그 밖의 티켓 실패와 서버의 연결 거절은 1초 뒤 새 티켓으로 한 번 다시 붙는다(예약은 하나). 전송 단절은 socket.io가 다시 붙는다. 실시간이 죽어도 화면은 막지 않는다.
- 로그아웃(`DELETE /bff/session`)은 백엔드 폐기를 시도하고, 실패해도 쿠키를 지운 뒤 204다.
- 갱신은 `src/proxy.ts`만 한다. 액세스 토큰 만료 60초 전이면 refresh 토큰으로 새 세션을 받아 응답 쿠키와 같은 요청의 쿠키를 함께 바꾼다. 그래서 BFF route는 갱신하지 않고 요청 쿠키를 읽는다. 갱신이 실패하거나 쿠키를 풀지 못하면 쿠키를 지운다. proxy는 리디렉션하지 않는다. 로그인 화면 이동은 ra-core `checkAuth`·`checkError`(401)가 맡는다.
- 여러 인스턴스에서는 같은 refresh 토큰으로 동시에 갱신할 수 있다. 갱신 요청을 같은 프로세스로 보내는 sticky session을 둔다.
- CSRF: GET이 아닌 `/bff/api/*`와 `POST`·`DELETE /bff/session`은 `Origin`이 `APP_URL`의 출처와 같아야 한다. `Origin`이 없거나 `null`이면 다른 출처로 보고 403이다. SameSite=Lax 쿠키와 함께 막는다.
- 백엔드가 401이면 BFF가 세션 쿠키를 지운다. authProvider의 `checkError`는 401에서만 로그아웃시키고 403은 화면에 알린다.

## 리소스와 로케일

- 리소스는 `src/providers/resource.ts`의 `defineResource`로 선언한다. 선언은 이름, 허용 정렬, ra 필터 키→계약 필터 키, 관계, 쓰기 필드, 동작별 권한 코드를 갖는다. 선언에 없는 정렬·필터 키는 보내지 않는다.
- 쓰기 필드는 `writable`(생성·수정 공통)과 선택 키 `createOnly`·`updateOnly`로 나눈다(D9). `create`는 `writable`+`createOnly`, `update`·`updateMany`는 `writable`+`updateOnly`만 보낸다. users는 생성에 `email`·`password`·`name`·`locale`, 수정에 `status`, 둘 다 `roleIds`다. 그래서 비밀번호는 PATCH로 나가지 않는다. `resources.test.ts`가 POST·PATCH 계약 본문과 대조한다.
- to-one 관계 `author`는 `authorId`로, to-many는 단수+`Ids`(`roles`→`roleIds`)로 펼친다. 쓰기 필드에 있는 관계 키만 `relationships`로 보낸다. `update`는 `previousData`와 비교해 바뀐 값만 보낸다. `updateMany`·`deleteMany`는 한 건씩 차례로 부르고 첫 실패에서 멈춘다.
- 등록 형식(D10): `src/resources/index.ts`가 `declarations`(dataProvider·authProvider용)와 `resources: ResourceProps[]`를 낸다. `src/app/admin-app.tsx`는 `resources.map((r) => <Resource key={r.name} {...r} />)`이다. 새 리소스는 `index.ts` 하나만 고친다. 화면 없는 참조 전용 files는 Task 23이 화면을 더할 때까지 `index.ts`에 둔다.
- 서버가 거절할 수 있는 삭제(users의 자기 자신 403 `permission.denied`, 마지막 관리자 422 `role.last_admin_protected`)는 `DeleteButton mutationMode="pessimistic"`의 확인 대화상자로 응답을 기다리고 일괄 삭제를 두지 않는다(D11). 거절하면 오류 알림을 보이고 행은 그대로다. users 편집 저장도 pessimistic이다. 시스템 역할(`isSystem`, 422 `role.system_role_protected`)은 편집 화면에 `DeleteButton`을 그리지 않는다. roles 편집 저장도 권한 상승 403·시스템 역할 이름 422를 기다리도록 pessimistic이다. roles의 `permissions`는 관계가 아니라 권한 코드 배열 속성이라(D18) `ReferenceArrayInput reference="permissions"`와 `CheckboxGroupInput`이 그대로 쓴다. users 생성은 역할을 고르지 않으면(빈 배열 포함) `relationships`를 빼 계약 기본값 member를 받는다.
- URL에는 로케일 접두사가 없다. 로케일은 ra-core store `locale`이며 기본 ko다. 앱 카탈로그 `messages/{ko,en}.json`은 polyglot(`%{x}`) 형식이다. 공유 카탈로그(ICU `{x}`)는 i18nProvider가 불러올 때 바꾼다.
- 라우터는 ra-core 기본 HashRouter 대신 `BrowserRouter`다. `[[...rest]]` 페이지가 모든 경로를 받는다.

## 테마

- Astryx는 StyleX 빌드 플러그인 없이 미리 빌드한 CSS를 쓴다. `src/app/globals.css`가 `reset.css`·`astryx.css`를, `src/astryx-themes.ts`가 테마 CSS·글꼴 CSS를 불러온다.
- 테마를 바꾸려면 `pnpm exec astryx theme add <name>`을 실행한다. `src/astryx-themes.ts`가 바뀌고 `admin-app.tsx`가 `themes[defaultThemeSlug]`를 `<Admin theme>`(필수)에 넘긴다. 테스트는 `scripts/test/admin-render.tsx`의 `testTheme`을 넘긴다.
- 모드는 ra-core store `theme`(`light`|`dark`)이며 값이 없으면 시스템 설정을 따른다.

## 1:1 목록

`src/admin/parity/react-admin-5.15.7.json`이 `@/admin`이 내야 할 react-admin 이름을 고정한다. `src/admin/parity/parity.test.ts`가 진입점과 목록을 맞춘다.

- 버전은 react-admin `v5.15.7`(ra-core와 같다)로 고정한다. 버전을 올리면 목록을 다시 뽑는다.
- 출처는 세 곳이다(JSON `sources`).
  - `docs/Reference.md`: Enterprise 아이콘이 없는 컴포넌트(`components`)와 Hooks 절의 훅(`hooks`). 링크 없이 적힌 `Tab`도 센다.
  - `packages/ra-ui-materialui/src/index.ts`와 그 아래 `export *` 전부
  - `packages/ra-input-rich-text/src/index.ts`: `RichTextInput` 문서 예제가 쓰는 툴바 이름 때문이다
  - 뒤의 두 곳에서 앞의 두 목록에 없는 값 export가 `exports`다.
- 제외 규칙(`excluded`, 이름→이유)
  - Enterprise Edition 컴포넌트(`FilterValue`)
  - MUI에만 의미가 있는 값: `*Classes`, MUI 테마 객체·문맥, `sx` 문맥, styled 루트·접두사·스타일, Drawer 폭 상수, MUI 테스트 도구, MUI 스크롤 래퍼
- 값 export만 센다. 타입은 런타임에 없어 검사하지 않는다. ra-ui-materialui가 `ra-core`에서 다시 내보내는 이름은 `export * from "ra-core"`가 낸다.
- `pendingNames`는 아직 없는 이름이다. 이름을 내는 Task가 자기 줄을 지운다. 테스트는 두 방향을 본다: 목록 이름은 `pendingNames`가 아니면 진입점에 있어야 하고, `pendingNames`의 이름은 진입점에 없어야 한다.
- `components`의 이름마다 `"<Name> 문서 예제`로 시작하는 제목의 테스트가 `src/admin/**/*.test.tsx`에 있어야 한다. `pendingNames`에 남은 컴포넌트는 아직 내지 않았으므로 이 검사에서 빠진다. 내기만 하고 예제가 없는 이름은 `pendingExamples`에 둔다. 테스트는 `pendingExamples`의 이름에 아직 예제가 없는 것도 확인한다.

목록을 다시 뽑는 절차(원본은 저장하지 않고 출력만 본다):

1. `gh api 'repos/marmelab/react-admin/contents/docs/Reference.md?ref=v5.15.7' -H 'Accept: application/vnd.github.raw'`에서 `## Components`·`## Hooks` 절의 ``* [`<Name>`]``·`` * `<Name>` `` 줄을 읽는다. `premium.svg` 아이콘이 붙은 줄은 뺀다.
2. `gh api 'repos/marmelab/react-admin/git/trees/v5.15.7?recursive=1'`로 파일 목록(tree)을 읽는다. `export * from "./x"`를 `x.ts`·`x.tsx`·`x/index.ts`·`x/index.tsx` 순으로 풀 때 쓴다.
3. 두 패키지의 `src/index.ts`부터 각 파일을 `gh api 'repos/marmelab/react-admin/contents/<경로>?ref=v5.15.7' -H 'Accept: application/vnd.github.raw'`로 읽으며 상대 경로의 `export *`를 따라간다.
4. 각 파일에서 값 export만 모은다: `export const|let|function|class|enum <이름>`, `export { a, b as c }`(`type` 지정은 뺀다). `export type`·`export interface`는 세지 않는다. 주석과 생성기의 템플릿 문자열(`export const ${…}`)은 이름이 아니다. `export * from "ra-core"`는 ra-core가 맡는다.
5. 1·4의 결과를 제외 규칙으로 나누고 각 목록을 정렬해 JSON에 쓴다.

## MUI와 다른 점

화면층의 이름·props·기본값·동작은 react-admin 5.15.7과 같다. 아래는 Astryx로 그리면서 생긴 차이와 일부러 다르게 한 것이다.

### 공통

| 항목          | react-admin(MUI)                                            | 여기                                                                                                                                                 |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 스타일 props  | `sx`, `variant`, `margin`, `fullWidth`, `size`, MUI 테마 등 | 받지 않는다. `className`만 받는다(입력은 `ra-input ra-input-<source>`와 함께 붙는다)                                                                 |
| 아이콘        | MUI 아이콘이 기본으로 붙는다                                | lucide 아이콘을 Astryx에 `ra:<이름>`으로 등록해 기본 아이콘으로 쓴다(M2 Task 3)                                                                      |
| 오프라인      | `offline` 기본 표시                                         | 참조 필드·입력과 InfinitePagination은 ra처럼 기본 `Offline`을 그린다(M2 Task 18). List·Edit·Show·InfiniteList는 아직 Base에 `offline={false}`를 준다 |
| 필수 라벨     | `FieldTitle`이 " \*"를 붙인다                               | Astryx `isRequired`가 표시한다                                                                                                                       |
| 라우터        | ra-core 기본 HashRouter(`/#/posts`)                         | `BrowserRouter`라 경로 URL(`/posts`)이다                                                                                                             |
| 작은 화면     | FAB 생성 버튼, 아래 고정 Toolbar, 사이드바 기본 닫힘        | 없다                                                                                                                                                 |
| Admin `theme` | 선택. 없으면 기본 MUI 테마                                  | 필수다. Astryx 빌드 테마는 CSS와 짝이라 `src/admin`이 기본값을 가질 수 없다. 앱은 `src/astryx-themes.ts`의 `themes[defaultThemeSlug]`를 넘긴다       |
| Astryx 문구   | `ra.navigation.*` 등                                        | Pagination 쪽 버튼·Selector 지우기 등 Astryx 내부 문구는 Astryx 한국어 모듈(`ko-KR`)이다                                                             |

### 껍데기(Task 9)

| 부품              | 다른 점                                                                                                                                                                                                                                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title             | `defaultTitle`이 문자열이면 그것도 `translate(v, { _: v })`로 번역한다(앱이 `title="app.title"`을 넘긴다). ra는 그대로 보인다. `record`가 없다. `preferenceKey`는 M2 Task 16이 더했다                                                                                                                                 |
| TitlePortal       | 제목이 `Heading level={6}`(h6)이다. ra는 h6 모양의 `span`이다                                                                                                                                                                                                                                                         |
| AppBar            | `alwaysOn`·`container`·`color`가 없다. `title` prop은 ra 5.15.7에도 없다                                                                                                                                                                                                                                              |
| Notification      | 알림 본문을 `CloseNotificationContext`로 감싸 `useCloseNotification`이 그 토스트를 닫는다(M2 Task 18). `multiLine`·`className`은 받지만 쓰지 않는다. undoable 알림도 창 blur에 멈춘다(ra는 `disableWindowBlurListener`). `autoHideDuration: 0`은 0ms 뒤 숨긴다. 타입은 `error`만 Astryx `error`이고 나머지는 `info`다 |
| ToggleThemeButton | Astryx 테마는 라이트·다크를 함께 가지므로 항상 보인다. 시스템 설정은 그릴 때 한 번 읽고 바뀌어도 따라가지 않는다                                                                                                                                                                                                      |
| LocalesMenuButton | 버튼 문구와 라디오 그룹 이름이 현재 언어 이름이다                                                                                                                                                                                                                                                                     |
| Menu              | `Menu.Item`(MenuItemLink)의 `primaryText`는 문자열만 받는다. `dense`는 `size="sm"`이다                                                                                                                                                                                                                                |
| Layout            | ErrorBoundary·`SkipNavigationButton`(AppShell이 건너뛰기를 가진다)이 없다. `Inspector`는 M2 Task 16이 더했다                                                                                                                                                                                                          |
| Confirm           | Astryx AlertDialog는 취소 버튼을 끄는 prop이 없어, 진행 중에는 취소·Esc를 눌러도 닫지 않는다(M2 Task 3). `confirmColor="warning"`은 Astryx `destructive`다                                                                                                                                                            |
| Error             | 오류 내용과 스택은 development에서만 보인다(ra는 production이 아니면 보인다). 도움말 링크 목록이 없다                                                                                                                                                                                                                 |
| LoginForm         | 로딩 아이콘 대신 Button `isLoading`이다                                                                                                                                                                                                                                                                               |

### 필드·입력(Task 10)

| 부품           | 다른 점                                                                                                                                                                                                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DateField      | `locales`가 없으면 브라우저 로케일이 아니라 현재 ra 로케일(`useLocaleState`)을 쓴다                                                                                                                                                                                                                                                                        |
| ReferenceField | 로딩은 `LinearProgress` 대신 작은 스피너다. 링크에 `_scrollToTop` state를 싣지 않는다                                                                                                                                                                                                                                                                      |
| Labeled        | `color`·`component`·`fullWidth`·`TypographyProps`가 없다                                                                                                                                                                                                                                                                                                   |
| TextInput      | `type`은 `text·password·email·search·tel·url`만이다. `helperText`는 문자열만 보인다. 오류는 `isTouched \|\| isSubmitted`일 때 보인다. `multiline`은 `TextArea rows={rows ?? minRows ?? 3}`이고 `maxRows` 자동 늘림이 없다. `label={false}`·`""`이면 요소 라벨을 시각적으로 숨기고 접근 이름은 `placeholder`나 source 라벨이다. Astryx `startIcon`을 받는다 |
| SelectInput    | 값은 문자열로 바꿔 넘기고 고르면 원래 값으로 되돌린다. `optionText` 요소는 그리지 않는다. 빈 항목 대신 필수가 아니면 지우기 버튼(`hasClear`)이다. `emptyText`가 없으면 Astryx 기본 자리표시자("선택…")가 보인다. ra는 빈칸이다. 생성 지원(`create`·`onCreate`)이 없다                                                                                      |
| SearchInput    | `source` 기본값은 `"q"`다. 끝 아이콘 대신 앞 `startIcon="search"`다. `size="small"`이 없다                                                                                                                                                                                                                                                                 |
| useInputStatus | 인자는 위치 인자가 아니라 객체 하나(`{ error, isTouched, isSubmitted }`)다. 돌려주는 값은 Astryx 입력의 `status`다                                                                                                                                                                                                                                         |

### 목록(Task 11)

| 부품             | 다른 점                                                                                                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| List·ListView    | `component`(Card)가 없고 `VStack`이다. `aside`는 react-admin처럼 목록 옆이고 Show·Edit View와 같은 `HStack`(본문 `VStack width="100%"`)이다(M2 Task 13)                                                                                                                                                |
| ListToolbar      | 작은 화면에서 줄 순서를 뒤집지 않고 줄바꿈만 한다                                                                                                                                                                                                                                                      |
| FilterButton     | 저장한 쿼리(saved queries, `disableSaveQuery`)는 M2 Task 14가 더했다. `variant`·`size`가 없다                                                                                                                                                                                                          |
| Pagination       | 쪽 크기 `Selector`(`ra.navigation.page_rows_per_page`), 범위 문구, 쪽 버튼(`actions`, 기본 `PaginationActions`) 순이다. 총수를 모르면 Astryx 이전·다음 버튼이다. `rowsPerPageOptions`는 숫자만 받는다. `slotProps`가 없다(M2 Task 13)                                                                  |
| Empty            | Astryx `EmptyState`이고 Inbox 아이콘이 없다                                                                                                                                                                                                                                                            |
| DataTable        | `rowSx`·`cellSx`·`sx` 대신 `rowClassName`·`className`이다. 하위 부품·NumberCol·expand·열 선택기·`bulkActionsToolbar`는 M2 Task 15가 더했다. 선택 툴바는 Astryx `TableSelectionToolbar`다                                                                                                               |
| DataTable.Col    | 정렬 머리는 ghost Button이고 정렬 중인 열에만 `aria-sort`를 단다. 값 칸은 `children` → `render` → `field` → `<TextField source>` 순이다                                                                                                                                                                |
| CreateButton     | `variant="primary"` 고정이다. `to`는 문자열·`LocationDescriptor`를 받는다(M2 Task 4)                                                                                                                                                                                                                   |
| BulkDeleteButton | Undo·Confirm 두 컴포넌트를 하나로 합쳤다. `confirmTitle`·`confirmContent`는 문자열만 받는다. 확인 모드의 pessimistic 삭제 뒤에도 목록 쿼리 무효화가 돈다. ra 5.15.7 `BulkDeleteWithConfirmButton`은 호출 시점 `onSettled`로 대화상자를 닫아 무효화를 잃는다. 오래된 목록이 남는 결함이라 일부러 고쳤다 |

### 상세·편집·생성·삭제(Task 12)

| 부품                  | 다른 점                                                                                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Show·Edit·Create View | 루트는 `VStack`, 본문은 Astryx `Card width="100%"`, aside는 옆 `HStack`이다                                                                                                                                                                                  |
| SimpleShowLayout      | `divider`가 없다. `spacing`은 Astryx gap 단계다                                                                                                                                                                                                              |
| SimpleForm            | `component`가 없다. 입력은 `VStack`으로 쌓는다                                                                                                                                                                                                               |
| Toolbar               | 작은 화면에서 아래에 고정하지 않는다                                                                                                                                                                                                                         |
| SaveButton            | `variant`·`color`가 없고 `primary` 고정이다. 꺼짐은 `aria-disabled`다                                                                                                                                                                                        |
| DeleteButton          | `DeleteWithUndoButton`·`DeleteWithConfirmButton`을 하나로 합쳤다. 두 이름은 모드를 고정한 래퍼다(M2 Task 4). `confirmTitle`·`confirmContent`는 문자열만 받는다. 확인 모드의 pessimistic 삭제 뒤에도 쿼리 무효화(getList·getMany·getManyReference)를 유지한다 |

### 문서 예제(M2 Task 2)

- 문서 예제 테스트는 MUI 요소(`Box`·`Typography`·`Stack`·`Card`·`Grid`·`IconButton`·`Drawer`·`MenuItem`, MUI 아이콘)를 기본 HTML 요소나 Astryx로 바꾸고, 아직 없는 부품은 빼고 옮긴다. 바꾼 내용은 각 테스트의 주석에 있다.

| 부품      | 다른 점                                                                                   |
| --------- | ----------------------------------------------------------------------------------------- |
| TextInput | `disabled`는 native `disabled` 대신 Astryx의 `aria-disabled="true"`와 `readonly`로 그린다 |

### 기본 아이콘과 기본 버튼(M2 Task 3)

- 기본 아이콘은 `lucide-react`(web과 같은 1.49.0) 그림이다. `ra:*` 아이콘은 `src/admin/core/icons.tsx`의 `withRaIcons`를 거친 테마의 `Theme`에만 있다. Admin은 받은 테마를 `withRaIcons`로 감싸 `Theme`에 넘긴다. 전역 `registerIcons`는 쓰지 않는다.
- 그 밖의 모든 `Theme` 아래에서는 `ra:*` 아이콘이 오류 없이 사라진다. Admin 안에 다시 둔 `Theme`도 마찬가지다. 그런 `Theme`에는 테마를 `withRaIcons(theme)`로 감싸 넘긴다.
- `ra:*` 덮어쓰기는 테마의 `icons`에 같은 키로 둔다. 테마 키가 이긴다. 전역 `registerIcons`로는 더 이상 덮어쓸 수 없다. 테마 항목이 전역 등록보다 먼저 읽히기 때문이다.
- Astryx Button은 `href` 밖의 props를 링크 컴포넌트(`RouterLink` → ra-core `LinkBase`)에 넘긴다. 그 길로 라우터 `state`를 실어 `_scrollToTop`을 react-admin처럼 보낸다.

| 부품                  | 다른 점                                                                                                                                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                | `label`은 문자열만 받는다. 작은 화면에서 아이콘 버튼으로 바뀌지 않는다. `color="error"`는 `destructive`, `variant`는 `contained`→`primary`·`outlined`→`secondary`·`text`→`ghost`다. `alignIcon="right"`는 아이콘 요소를 Astryx `endContent`로 넘긴다 |
| IconButtonWithTooltip | `label`은 문자열만 받는다. 툴팁은 Astryx IconButton `tooltip`이다                                                                                                                                                                                    |
| PrevNextButtons       | 로딩은 `LinearProgress` 대신 작은 스피너, 오류는 Astryx `error` 아이콘이다. 앞뒤 레코드가 없으면 빈 상자 대신 아무것도 그리지 않는다                                                                                                                 |
| SortButton            | MUI Menu 대신 Astryx `DropdownMenuRadioGroup`이다. 작은 화면의 아이콘 버튼이 없다                                                                                                                                                                    |
| SkipNavigationButton  | CSS 없이 포커스 때만 보이려고, 포커스 전에는 `VisuallyHidden` 안에 두고 포커스를 받으면 꺼내 다시 포커스한다. 기본 `Layout`은 AppShell의 건너뛰기 링크를 쓰므로 이 버튼을 그리지 않는다                                                              |
| DeleteButton          | 확인 모드도 `unselect([id], true)`로 모든 store의 선택을 푼다. ra 5.15.7 `DeleteWithConfirmButton`은 현재 store만 푼다. 합친 버튼의 두 모드를 ra-core `useDeleteController`(undoable)와 맞췄다                                                       |

### 변경 버튼(M2 Task 4)

- `UpdateButton`·`BulkUpdateButton`은 Delete처럼 Undo·Confirm 두 컴포넌트를 하나로 합쳤다. `UpdateWithUndoButton`·`UpdateWithConfirmButton`·`BulkUpdateWithUndoButton`·`BulkUpdateWithConfirmButton`·`DeleteWithUndoButton`·`DeleteWithConfirmButton`·`BulkDeleteWithUndoButton`·`BulkDeleteWithConfirmButton`은 합친 버튼에 `mutationMode`를 고정한 래퍼다.
- 확인 래퍼는 `pessimistic`(기본)·`optimistic`만 받는다. ra의 WithConfirm 컴포넌트는 `undoable`도 받아 Confirm 뒤 undoable로 부른다. 여기서는 타입에서 빼고, 타입을 피해 넘겨도 `pessimistic`으로 바꿔 Confirm을 띄운다.
- Update·BulkUpdate의 확인 모드는 ra 5.15.7처럼 pessimistic이면 `mutationOptions.onSettled`에서, optimistic이면 확인을 누를 때 대화상자를 닫는다. 알림·이동·선택 풀기는 ra-core 컨트롤러 기본값 그대로다. `useUpdate`·`useUpdateMany`에는 자기 `onSettled`가 없어 Delete와 달리 잃는 갱신이 없다. pessimistic에서는 쿼리를 무효화하지 않고 서버 응답으로 getList·getOne 캐시를 고친다. 감싼 `onSuccess`·`onError`로 닫는 방식(M1 Task 12 판정)은 Delete에만 쓴다.

| 부품                                                | 다른 점                                                                                                                                                                            |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UpdateButton                                        | `confirmTitle`·`confirmContent`는 문자열만 받는다. 기본 문구 키는 ra와 같은 `ra.message.bulk_update_*`(`smart_count: 1`)이다. Astryx ghost Button이다                              |
| BulkUpdateButton                                    | `confirmTitle`·`confirmContent`는 문자열만 받는다. `data` 기본값(`[]`)이 없고 필수다. 확인 모드의 `confirmColor`가 없다(ra에도 없다)                                               |
| BulkExportButton                                    | Astryx ghost Button이다                                                                                                                                                            |
| DeleteWithConfirmButton·BulkDeleteWithConfirmButton | 합친 DeleteButton·BulkDeleteButton을 따른다. 그래서 DeleteWithConfirmButton도 삭제 뒤 `unselect([id], true)`로 모든 store의 선택을 푼다(ra는 현재 store만). 쿼리 무효화도 유지한다 |

### 값 필드(M2 Task 5)

- `RichTextField`는 `dompurify`(3.5.0)로 거른 HTML만 `section.ra-rich-text`의 `dangerouslySetInnerHTML`로 그린다. 린트는 원시 HTML 주입(`dangerouslySetInnerHTML` 속성·객체 키·대입, `innerHTML`·`outerHTML`, `insertAdjacentHTML`·`createContextualFragment`·`document.write`)을 화면 코드 전체에서 막는다. 예외는 파일 `src/admin/field/RichTextField.tsx` 하나다(D7). 원시 요소는 린트가 `div`·`span`·`section`을 막고, `section`의 예외는 이 파일의 `section.ra-rich-text`(D7)와 숨긴 탭 패널 `src/admin/core/TabPanel.tsx`(G17) 둘이다.
- 저장된 HTML은 신뢰하지 않으므로 DOMPurify 기본값과 react-admin보다 더 막는다. 사용자 `purifyOptions`는 그 위에 합치고, `FORBID_TAGS`는 기본 목록에 더해진다.
  - 요소: `style`(화면 전체 CSS), `form`·`input`·`button`·`select`·`textarea`·`option`·`fieldset`(화면을 덮는 가짜 로그인 폼). 안의 글자는 남는다.
  - `style` 속성: 값에 `url(`·`image(`·`image-set(`, CSS 이스케이프(`\`)·주석(`/*`)이 들면 속성째 버린다. 외부 이미지는 `img`로 허용하므로 CSS로 숨긴 요청·스크립트 URL을 막는 것이다.
  - `style` 선언: 허용 목록이다. Tiptap 확장(D7)이 내는 `color`·`background-color`·`text-align`·`font-weight`·`font-style`·`text-decoration`·`text-decoration-line`·`font-size`·`font-family`만 브라우저 CSS 파서가 다시 쓴 형태(`color: red;`)로 남기고 나머지 선언은 모두 버린다. 금지 목록(position·transform…)으로는 outline·box-shadow·음수 margin·큰 border 덮개를 막지 못했다. 단축형은 허용한 속성만 남는다(`background: red` → `background-color: red;`). 남는 선언이 없으면 속성을 버린다.
  - 본문 칸은 `src/app/rich-text.css`(`globals.css`가 가져온다)에서 `section.ra-rich-text { contain: paint; overflow: clip; isolation: isolate; position: relative; }`로 가둔다. 허용한 선언(큰 `font-size` 등)도 칸 밖을 그리거나 화면 위에 쌓이지 못한다.
  - 이 style 훅은 `sanitize` 한 번 동안만 DOMPurify 기본 인스턴스에 달고 바로 뗀다. 다른 코드의 DOMPurify 사용과 섞이지 않고 `removeAllHooks()`에도 풀리지 않는다.
  - 다른 코드가 `DOMPurify.setConfig()`를 부르면 DOMPurify가 호출별 설정을 무시하므로 위 `FORBID_TAGS`도 풀린다. 앱에서 `setConfig()`를 쓰지 않는다.
  - DOM이 없어 DOMPurify가 원문을 돌려줄 환경(서버 렌더)에서는 아무것도 그리지 않는다. admin은 `ssr: false`다.
- `EmailField`·`UrlField`·`FileField`는 react-admin처럼 라우터를 거치지 않는 `<a>`다(Astryx `Link as="a"`). `UrlField`·`FileField`는 ra-core `getSafeUrl`로 스크립트 URL을 막는다. 막힌 링크는 href가 없어 Astryx가 링크 모양 버튼으로 그린다.

| 부품           | 다른 점                                                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BooleanField   | MUI Tooltip 대신 Astryx `Icon label`이 접근 이름이다. `TrueIcon`·`FalseIcon`은 Astryx 아이콘 이름이나 SVG 컴포넌트다(기본 `ra:true`·`ra:false`)          |
| ChipField      | Astryx `Token size="sm"`이다                                                                                                                             |
| NumberField    | `locales`가 없으면 브라우저 대신 현재 ra 로케일이다. 표가 읽는 `NumberField.textAlign`은 `right`다                                                       |
| UrlField       | 앵커 속성은 `target`·`rel`만 받는다                                                                                                                      |
| TextArrayField | MUI Chip·Stack props(`size`·`color`·`variant`·`direction`)가 없다. `HStack gap wrap` 안의 Astryx `Token`이다                                             |
| RecordField    | 라벨은 Astryx `FieldLabel`(`isGroupLabel`)이다. `inline`은 `HStack`이고 라벨 최소 너비가 없다. `TypographyProps`·`sx`가 없다                             |
| RichTextField  | 루트가 `Typography` 안의 `span`이 아니라 `section.ra-rich-text`다. 가두기 규칙은 `src/app/rich-text.css`에 있고 본문 서식은 Task 11이 같은 파일에 더한다 |
| FileField      | 목록은 `ul`(`VStack`)·`li`(`HStack`)다. 단일 값의 빈 자리 `div`를 그리지 않는다                                                                          |
| ImageField     | `img` 대신 Astryx `Thumbnail src alt`다. `title` 속성이 없다                                                                                             |
| LinearProgress | `timeout` 전에는 높이를 잡는 빈 `span` 대신 아무것도 그리지 않는다. 막대는 Astryx `ProgressBar isIndeterminate`이고 접근 이름은 `ra.page.loading`이다    |

### 참조·반복 필드(M2 Task 6)

- `offline` 기본값은 react-admin과 같은 `<Offline variant="inline" />`다(M2 Task 18).
- `ReferenceManyCount`·`Count`의 `link`는 `?filter=`에 JSON을 `encodeURIComponent`로 넣은 문자열 href다. react-admin은 react-router `to={{ pathname, search }}`다. 목록이 읽는 필터 값은 같다.

| 부품                         | 다른 점                                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SingleFieldList              | MUI Stack 대신 `HStack gap wrap`이다. `direction`·Stack props가 없고 `gap`은 Astryx 간격 단계다. 기본 자식은 MUI Chip 대신 레코드 대표 문구의 Astryx `Token size="sm"`이다 |
| ReferenceArrayField          | 루트는 MUI 블록 `span` 대신 `VStack gap={1}`이다. `sx`가 없다                                                                                                              |
| ReferenceManyCount           | MUI Typography 대신 `Text hasTabularNumbers`다. 대기는 `Spinner size="sm"`, 오류는 Astryx `error` 아이콘이다. Typography props가 없다                                      |
| Count                        | MUI Typography·Link props가 없고 `className`만 받는다. 숫자는 `Text hasTabularNumbers`다                                                                                   |
| TranslatableFields           | MUI AppBar·Tabs 대신 Astryx `TabList role="tablist"`와 `Tab`이다. 내부 `TranslatableFieldsTabs`의 `TabsProps`가 없다                                                       |
| TranslatableFieldsTabContent | Astryx 스택의 `display`가 `hidden` 속성을 덮어서, 고르지 않은 로케일의 패널은 숨기는 대신 그리지 않는다                                                                    |

### 기본 입력(M2 Task 7)

- 공통: 라벨·도움말·오류·필수·`ra-input ra-input-<source>` class는 `useInputParts`가 만든다. `helperText`는 문자열만 Astryx `description`으로 번역해 보인다. `label={false}`면 라벨을 숨기고 접근 이름은 `placeholder`나 번역한 source 라벨이다(SelectInput도 같다, D23).
- Astryx `Switch`·`RadioList`·`CheckboxList`는 `isRequired`면 native `required`를 달아 브라우저 검증이 ra 검증 문구를 가로챈다. 그래서 RadioButtonGroupInput·CheckboxGroupInput은 컨트롤 라벨을 숨기고 `Labeled`의 `FieldLabel isRequired`(보이는 표시만)로 감싼다. BooleanInput은 native required가 꺼진 값(false) 제출까지 막으므로 필수 표시를 하지 않는다. 검증은 ra-core가 그대로 한다.
- Checkbox·SelectArray 선택지 입력은 Astryx에 문자열 값을 넘기고 원래 값(숫자 id 등)으로 되돌린다. RadioButtonGroupInput은 react-admin과 같이 문자열을 낸다. 생성 지원(`create`·`onCreate`)은 Task 8이 SelectInput·SelectArrayInput에 더했다.

| 부품                  | 다른 점                                                                                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BooleanInput          | MUI FormGroup·Switch 대신 Astryx `Switch`다. `row`가 없고 `options`는 Astryx `SwitchProps`다                                                                                   |
| NullableBooleanInput  | MUI select TextField 대신 Astryx `Selector`다. 빈 선택지 `ra.boolean.null`의 한국어는 빈칸이다                                                                                 |
| NumberInput           | Astryx `NumberInput`은 숫자를 blur·Enter에서 확정한다. 비울 수 있도록 `hasClear`를 켜고 지우면 `null`이다. `step="any"`는 Astryx 기본 1이다. `format`의 결과는 숫자로 읽는다   |
| PasswordInput         | Astryx TextInput에는 끝 장식 자리가 없어 보이기 전환 `IconButton`(`ra:visibility`·`ra:visibilityOff`)을 입력 옆 `HStack`에 둔다                                                |
| DateInput             | MUI `type="date"` 대신 Astryx `DateInput`(달력·입력)이다. 값과 `format`은 react-admin과 같고(지역 날짜 `YYYY-MM-DD`), 지우기 버튼이 있다. 보이는 글자는 Astryx 로케일 형식이다 |
| DateTimeInput         | Astryx `DateTimeInput`의 날짜·시간 두 칸이다. 값은 react-admin과 같이 시간대 없는 지역 `YYYY-MM-DDTHH:mm`이다. 계약의 ISO는 화면에서 `parse`로 바꾼다(D13)                     |
| TimeInput             | Astryx `TimeInput`이다. 보이는 값은 `HH:mm`이고 기본 `parse`는 react-admin과 같이 오늘 날짜의 그 시각 `Date`다. ko는 12시간제로 보인다                                         |
| RadioButtonGroupInput | Astryx `RadioList`이고 `row`(기본 true)면 `orientation="horizontal"`이다. 고른 값은 react-admin과 같이 문자열이다. 대기 중에는 `Labeled`+`LinearProgress`다                    |
| CheckboxGroupInput    | Astryx `CheckboxList`다. 세로 목록뿐이라 `row`(ra 기본 true)·`labelPlacement`가 없고 `options`는 Astryx `CheckboxListProps`다                                                  |
| SelectArrayInput      | MUI multiple Select·Chip 대신 Astryx `MultiSelector triggerDisplay="badges"`다. `optionText` 요소는 그리지 않는다                                                              |
| TextArrayInput        | MUI freeSolo Autocomplete 대신 Astryx `Tokenizer`다. 입력한 글자를 선택지 하나로 제안하고 고르면 토큰이 된다. blur로 확정하는 `autoSelect`는 없다                              |
| InputHelperText       | 오류는 `FieldStatus`, 글자는 `Text type="supporting"`이다. 빈 helperText는 폭 없는 공백 대신 아무것도 그리지 않는다                                                            |
| LoadingInput          | 꺼진 입력과 스피너 대신 라벨과 `timeout`(기본 1000ms) 뒤의 입력 칸 높이 `Skeleton`이다. `fullWidth`·`margin`·`size`·`variant`가 없다                                           |
| ResettableTextField   | Astryx TextInput의 `hasClear`다. 값이 있을 때만 보이고 `clearAlwaysVisible`이 없다. `onChange`는 이벤트가 아니라 문자열을 받는다                                               |

### 참조·자동완성 입력(M2 Task 8)

- AutocompleteInput은 한 값이면 Astryx `Typeahead`, `multiple`(AutocompleteArrayInput)이면 `Tokenizer`다. MUI Autocomplete 대신 `searchSource`로 선택지를 준다(D19).
  - 참조 안에서는 입력한 글자를 `debounce`(기본 250ms) 뒤 `filterToQuery`(기본 `{ q }`)로 ChoicesContext `setFilters`에 넘기고, 그 필터의 목록 읽기가 끝난 뒤의 선택지를 돌려준다. 참조 밖(`choices`)에서는 기다리지 않고 글자로 거른다(`matchSuggestion`이 있으면 그것으로).
  - 포커스하면 빈 글자의 선택지를 보인다(MUI `openOnFocus`). 값이 바뀌어도 필터를 따로 비우지 않고 다음 포커스의 빈 검색이 비운다.
  - 생성은 ra-core `useSupportCreateSuggestion`을 그대로 쓴다. 생성 항목(`ra.action.create_item`, 빈 글자면 `createLabel`)을 결과 끝에 붙이고, 고르면 `onCreate(filter)` 결과 또는 `create` 요소(`useCreateSuggestionContext`)가 넘긴 레코드를 값으로 고른다. 만든 레코드는 선택지에 아직 없어도 보이도록 기억한다.
  - MUI 전용(`TextFieldProps`·`ChipProps`·`clearOnBlur`·`openText`·`size`·`variant`)과 `setFilter`·`limitChoicesToValue`·`loadingText`는 받지 않는다. Typeahead에는 `name`·blur 자리가 없어 메뉴가 닫힐 때 blur를 알린다.
- ReferenceInput·ReferenceArrayInput: ra-core Base에 기본 자식(AutocompleteInput·AutocompleteArrayInput)을 준다. `offline` 기본값은 ra와 같은 `<Offline variant="inline"/>`이고 AutocompleteInput도 선택지 없이 요청이 멈추면 그것을 그린다(M2 Task 18).
- 목록 읽기 오류는 ra와 같이 자식 입력의 오류 상태(Astryx `status`)로 보인다. ReferenceError(ra에서 deprecated)는 따로 쓰는 부품이고 Astryx `TextInput`의 꺼진 오류 상태다. `label`은 문자열만 보인다.
- SelectInput·SelectArrayInput의 생성 항목은 선택지 끝의 문자열 옵션이다. `createLabel`이 요소면 글자가 비고, `createHintValue` 안내 항목은 없다.
- 생성 대화상자는 ra처럼 사용자의 `create` 요소가 그린다(문서 예제의 MUI `Dialog`는 Astryx `Dialog`로 바꾼다).

### 배열·번역 입력(M2 Task 9)

| 부품                         | 다른 점                                                                                                                                                                                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ArrayInput                   | MUI FormControl·InputLabel 대신 Astryx `Field`(`isGroupLabel`)다. `helperText`는 라벨 아래 `description`(MUI는 목록 아래)이고, 배열 오류(`root`)는 `status`다. `margin`·`variant`·MUI FormControl props가 없다                                        |
| SimpleFormIterator           | MUI `ul`/`li` 대신 `VStack role="list"`와 항목마다 `Card role="listitem"`이다. 버튼 줄은 hover 때만 보이지 않고 늘 보인다. `fullWidth`는 받지만 쓰지 않고 `sx`·`RaSimpleFormIterator-*` class가 없다                                                  |
| SimpleFormIteratorItem       | Card 안의 `HStack`에 순번(`Text type="supporting"`)·입력(`inline`이면 줄바꿈하는 `HStack`, 아니면 `VStack`)·버튼을 둔다. 작은 화면에서 세로로 바뀌지 않는다                                                                                           |
| 전체 지우기                  | ra와 같이 `Confirm`(`ra.action.clear_array_input`·`ra.message.clear_array_input`) 뒤에 비운다. 아이콘은 `ra:clear`(lucide `CircleX`)다. `ClearArrayButton`은 react-admin처럼 따로 내지 않는다                                                         |
| AddItemButton 등             | `IconButtonWithTooltip`(`ra:add`·`ra:remove`·`ra:up`·`ra:down`)이고 MUI `color`가 없다. 끝 항목의 이동 버튼은 Astryx 방식대로 `aria-disabled`다                                                                                                       |
| TranslatableInputs           | MUI AppBar·Tabs 대신 Astryx `TabList role="tablist"`다. `margin`·`sx`·`StackProps`가 없고 `fullWidth`는 받지만 쓰지 않는다. ra와 같이 `defaultLocale`이 없으면 화면 로케일을 고른다                                                                   |
| TranslatableInputsTab        | 오류 class 대신 오류가 있는 로케일 탭의 `endContent`에 `StatusDot variant="error"`(라벨 `ra.message.invalid_form`)를 단다                                                                                                                             |
| TranslatableInputsTabs       | `TabsProps`(MUI)가 없다                                                                                                                                                                                                                               |
| TranslatableInputsTabContent | 고르지 않은 로케일도 그려 두고 숨긴다(폼 그룹의 검증·오류 점이 이어진다). Astryx 스택의 `display`가 `hidden`을 덮으므로 공용 `TabPanel`(display를 정하지 않는 `section role="tabpanel" hidden`, G17)이 숨김을 맡는다. 레이아웃은 그 안의 `VStack`이다 |

### 파일 입력(M2 Task 10)

| 부품              | 다른 점                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FileInput         | react-dropzone 대신 Astryx `FileInput mode="dropzone"`이다. Astryx 값은 늘 비워 두고(이름 표시·지우기 버튼이 `validateFileRemoval`을 건너뛰므로) 고른 파일은 아래 미리보기로만 보인다. `maxSize`는 Astryx가 검사해 오류 문구를 보이고(react-dropzone은 조용히 버린다), `minSize`는 조용히 버린다                                                                                        |
| FileInput props   | `accept`는 react-dropzone 객체 형식을 받아 `type,확장자` 문자열로 넘긴다. `options`는 react-dropzone 옵션 대신 Astryx FileInput props이고 `options.onDrop`이 없다. `placeholder`는 문자열, `removeIcon`은 MUI SvgIcon 대신 아이콘 컴포넌트다. `inputProps`·`sx`가 없다                                                                                                                  |
| ImageInput        | react-admin과 같이 `accept` 기본값이 없고 문구 키(`ra.input.image.*`)만 다르다                                                                                                                                                                                                                                                                                                          |
| ImageInputPreview | react-admin 내부 `FileInputPreview`를 같은 이름으로 낸다. MUI IconButton 대신 `IconButtonWithTooltip`(`ra.action.delete`, 기본 아이콘 `ra:remove`)과 미리보기를 `HStack`에 둔다                                                                                                                                                                                                         |
| PostEdit(골든)    | react-admin 기본 undoable 대신 `mutationMode="pessimistic"`이다. undoable은 저장 즉시 목록으로 가고 5초 뒤 업로드하므로, 업로드가 실패하면 폼 값과 고른 파일이 사라지고 그동안 캐시의 커버 값이 `{ rawFile }` 객체라 참조가 `/files/[object Object]`가 된다(Review Focus 2). 툴바의 삭제는 `DeleteWithUndoButton`으로 실행 취소를 유지한다. Create는 react-admin 기본이 pessimistic이다 |

### 리치 텍스트와 제자리 편집(M2 Task 11)

| 부품                 | 다른 점                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RichTextInput        | ra-input-rich-text 5.15.7과 같은 Tiptap 3 확장·값(HTML 문자열)·갱신 흐름이다. MUI `Labeled`·`FormHelperText` 대신 Astryx `Field`(라벨·도움말·오류)로 감싼다. contenteditable에 `role="textbox"`·`aria-labelledby`를 직접 단다. `fullWidth`·`sx`가 없고 편집면 서식은 `src/app/rich-text.css`의 토큰이다. Tiptap 3이 Next.js를 알아채고 dev에서 매번 경고하므로 `immediatelyRender: false`를 먼저 두고 `editorOptions`가 덮게 한다(화면은 클라이언트에서만 그린다) |
| RichTextInputToolbar | MUI `div` 대신 Astryx `Toolbar`(`label`은 `ra.tiptap.toolbar`, roving tabindex)의 시작 칸에 줄바꿈하는 `HStack`으로 둔다. `size`는 small·medium·large를 Astryx sm·md·lg로 바꾼다                                                                                                                                                                                                                                                                                  |
| 툴바 버튼            | MUI `ToggleButtonGroup`·`ToggleButton` 대신 Astryx 같은 이름 부품이다. 그룹은 접근 이름이 필요해 `ra.tiptap.format`·`alignment`·`list`를 더했다. props는 MUI 버튼 props 대신 `size`만 받는다. `LevelSelect`는 MUI List·Menu 대신 Astryx `Selector`(라벨 `ra.tiptap.select_level`)라 `current_level` 문구를 쓰지 않는다                                                                                                                                            |
| ColorButtons         | react-admin과 같은 MUI 팔레트 7색×5단계(900·700·500·300·100)의 고정 색을 저장한다(G18). 본문은 Astryx 토큰이 없는 web·모바일도 보이기 때문이다. 값은 `src/admin/input/rich-text/palette.ts` 하나에 있고, hex 린트는 이 파일만 허용한다(`scripts/lint/design.mjs`의 `paletteFile`). Card+OutsideListener 대신 Astryx `Popover` 안의 아이콘 버튼 격자이고, 견본은 저장할 색으로 칠하며 이름은 `ra.tiptap.palette.<색> <단계>`다                                     |
| ra.tiptap.\*         | ra-language-english에 없어 `src/providers/i18n/ra-tiptap.ts`에 ko·en을 함께 두고 합친다(G6). 영어는 ra 기본값(`_`)과 같다                                                                                                                                                                                                                                                                                                                                         |
| InPlaceEditor        | 숨긴 원시 제출 `<button>` 대신 입력 칸의 Enter(자식이 처리하지 않은 것)와 바깥 blur에서 폼을 `requestSubmit()`한다. MUI 포털 대신 Astryx `[popover]`로 옮기는 blur를 무시한다. 읽기 상태는 키보드로도 연다(`role="button"`, Enter·Space). lodash `isEqual` 대신 작은 깊은 비교를 쓴다. `sx` 대신 `className`이다. IME 조합을 끝내는 Enter(`isComposing`·keyCode 229)는 브라우저 암묵 제출처럼 건너뛴다                                                            |

### 탭 폼·탭 상세·뷰 액션(M2 Task 12)

- 탭 머리는 Astryx `TabList`·`Tab`이다. `syncWithLocation`(기본 true)이면 탐색 탭이고 각 탭은 `href`(`…/<경로>`, 검색어 유지) 링크다. 고른 탭은 `aria-current`다. 맞추지 않으면 TabbedForm은 `role="tablist"`(`panelId`로 패널과 잇는다), TabbedShowLayout은 버튼 탭이다. MUI `Divider`는 `hasDivider`다.
- TabbedForm은 react-admin처럼 모든 탭의 입력을 그리고 고르지 않은 탭을 숨긴다. MUI `Stack`의 `display: none`·`aria-hidden` 대신 공용 `TabPanel`(`section role="tabpanel" hidden`, G17)이다. TabbedShowLayout은 react-admin처럼 고른 탭만 그린다.

| 부품                                  | 다른 점                                                                                                                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FormTab·Tab                           | `label`은 문자열만 받는다(Astryx `Tab label`). `count`가 문자열·숫자면 `label (count)` 글자, 다른 노드면 `endContent`다. `iconPosition`·`sx`·MUI Tab props가 없다             |
| FormTabHeader                         | 오류 탭은 MUI 빨간 글씨 대신 `error` 클래스와 `endContent`의 `StatusDot`(error, 이름 `ra.message.invalid_form`)이다                                                           |
| TabbedFormTabs·TabbedShowLayoutTabs   | MUI `Tabs` props(`variant`·`scrollButtons` 등)가 없고 넘치면 Astryx가 가로로 흘린다. `onChange`는 `(event, value)` 대신 Astryx처럼 `(value: string)`이고 순서 값도 문자열이다 |
| TabbedForm·TabbedFormView             | `component`(CardContent)·`sx`가 없고 `VStack`이다                                                                                                                             |
| TabbedShowLayout                      | `divider`·`sx`가 없다. `spacing`은 Astryx gap 단계다. 내용 여백은 `paddingBlock 1`·`paddingInline 2`다                                                                        |
| CreateActions·EditActions·ShowActions | MUI `ToolbarProps` 대신 `className`과 `has*`·`resource`만 받는다. CreateView는 react-admin처럼 기본 actions가 없다                                                            |
| Toolbar                               | 자식이 없을 때만 SaveButton·DeleteButton을 양 끝에 둔다. 사용자 자식은 react-admin처럼 시작 쪽이다                                                                            |

### 목록 확장과 필터 사이드바(M2 Task 13)

| 부품                          | 다른 점                                                                                                                                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SimpleList                    | Astryx `List`·`ListItem`이다. primary=`label`, secondary=`description`, tertiary·오른쪽 아바타·아이콘=`endContent`, 왼쪽=`startContent`다. 경로가 정해지면 `href`, `rowClick` 함수면 `onClick`이다. `rowSx`·`rowStyle`·`linkType`이 없다. 아바타 콜백의 문자열은 URL이면 `src`, 아니면 `name`(머리글자)이고 요소는 그대로 보인다 |
| SimpleListLoading·Placeholder | MUI 회색 span·Avatar 대신 높이 `1em`의 Astryx `Skeleton`과 빈 `Avatar`다                                                                                                                                                                                                                                                         |
| InfinitePagination            | `CircularProgress` 대신 `Spinner`(이름 `ra.page.loading`)다. 기본 `offline`은 ra와 같은 `<Offline/>`다(M2 Task 18). `sx` 대신 `className`이다                                                                                                                                                                                    |
| PaginationActions             | MUI `Pagination` 대신 Astryx `Pagination`이다. 쪽 버튼 이름은 ra 번역 키가 아니라 Astryx 번역이다. `onPageChange`의 이벤트는 `null`이다. 한 쪽뿐이면 아무것도 그리지 않는다                                                                                                                                                      |
| ListActions                   | MUI `ToolbarProps` 대신 `className`·`exporter`·`filters`·`hasCreate`·`resource`만 받는다                                                                                                                                                                                                                                         |
| FilterListSection·FilterList  | MUI Typography overline 대신 `Text type="label"`, MUI dense List 대신 `List density="compact"`다                                                                                                                                                                                                                                 |
| FilterListItem                | 고른 항목은 MUI `selected`·취소 IconButton 대신 Astryx `isSelected`(`aria-current="true"`)와 `endContent`의 `ra:true` 아이콘이다. 다시 누르면 꺼진다. lodash `matches`·`pickBy` 대신 같은 동작의 작은 함수다                                                                                                                     |
| FilterLiveSearch              | ra처럼 `TextInput`(resettable)이고 끝 아이콘 대신 앞 `startIcon="search"`다. `hiddenLabel`이면 라벨을 숨기고 자리표시자로 쓴다. `variant`·`fullWidth`가 없다                                                                                                                                                                     |
| FilterButtonMenuItem          | react-admin처럼 `menuitemcheckbox`·`aria-checked`이고 Astryx `DropdownMenuCheckboxItem`(`hasCloseOnSelect`로 고르면 닫힌다)이다. MUI 체크박스 아이콘 대신 Astryx 체크 표시다. `autoFocus`는 받기만 한다                                                                                                                          |
| FilterFormInput               | 숨기기 버튼은 `RemoveCircleOutline` 대신 `close` 아이콘의 Astryx `IconButton`이다. `size="small"`을 넣지 않는다                                                                                                                                                                                                                  |

### 저장한 쿼리(M2 Task 14)

| 부품                           | 다른 점                                                                                                                                                                                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SavedQueriesList               | ra처럼 FilterList 머리 오른쪽에 저장(`ra:savedQuery`)·지우기(`ra:close`) 버튼이나 도움말을 두지만, 절대 위치 대신 `FilterListSection` 머리와 같은 줄의 `HStack` 끝이다. 도움말은 MUI `HelpIcon` 대신 `Tooltip` 안의 `info` 아이콘(이름 `ra.saved_queries.help`)이다          |
| SavedQueryFilterListItem       | Astryx `ListItem`이다. 고른 항목은 `isSelected`(`aria-current`)와 끝의 `ra:clear` 아이콘이다. ra의 끝 취소 IconButton은 행과 같은 일을 해서 따로 두지 않는다. ra처럼 누르면 filter·displayedFilters만 바꾸고 첫 쪽으로 간다(sort·perPage는 그대로다)                         |
| AddSavedQueryDialog            | MUI Dialog·form 대신 Astryx `Dialog`(`purpose="form"`)·`DialogHeader`·`TextInput`이다. form submit 대신 `onEnter`로 Enter에 저장한다                                                                                                                                         |
| RemoveSavedQueryDialog         | MUI Dialog 대신 `Confirm`(Astryx `AlertDialog`)이다. 확인 뒤 직접 닫는다                                                                                                                                                                                                     |
| Add/RemoveSavedQueryIconButton | MUI `IconButtonProps` 대신 `className`만 받는다. 아이콘은 `ra:savedQuery`·`ra:close`다                                                                                                                                                                                       |
| FilterButton                   | 저장 쿼리 메뉴는 ra처럼 적용(`ra:savedQuery`)·`ra.saved_queries.remove_label_with_name`(`ra:remove`)·`ra.saved_queries.new_label`(`ra:add`)이다. 적용은 `@marmelab/query-string` 대신 `URLSearchParams`로 검색 문자열을 만든다. lodash `isEqual` 대신 `core/isDeepEqual`이다 |

### DataTable 하위 부품과 열 선택기(M2 Task 15)

| 부품                                 | 다른 점                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DataTable                            | `body`·`head`·`foot`·`row`는 Astryx `TableBody`·`TableHeader`·`TableRow`를 그리는 컴포넌트를 받는다. `rowSx` 대신 `rowClassName(record, index)`다. Fragment 안의 `DataTable.Col`을 펼쳐 열로 센다(로딩 칸 수·열 순서·열 선택기 모두, D23). react-admin은 Fragment를 열 하나로 센다. `DataTableClasses`의 `RaDataTable-*` 이름은 행의 `RaDataTable-row`만 단다                                                                      |
| DataTableLoading                     | ra처럼 1초 뒤에 머리 한 줄과 `nbFakeLines`줄을 보인다. `Placeholder`(Astryx `Skeleton`)이다. 펼침·선택 칸은 쓸 수 없는 체크박스·펼침 아이콘 대신 빈 칸이다                                                                                                                                                                                                                                                                         |
| DataTableRow·ExpandRowButton         | 펼친 내용 줄은 ra처럼 늘 있고(`id`가 `aria-controls` 대상) 닫히면 MUI `Collapse` 대신 `hidden`이며 내용을 내린다. Astryx `TableRow` 스타일은 `display`를 정하지 않아 reset의 `[hidden]{display:none}`이 줄을 숨긴다. 펼침 버튼은 Astryx `IconButton`(`ra:expand`/`ra:collapse`)이다. 머리의 모두 펼치기 버튼(ra `ExpandAllButton`, 공개 이름이 아니다)도 같은 버튼이다                                                             |
| SelectRowCheckbox·SelectPageCheckbox | Astryx `CheckboxInput`(라벨 숨김)이다. 행 선택은 ra처럼 체크박스 클릭만 바꾸고 칸을 누르면 `rowClick`이 돈다(M1의 칸 전체 클릭을 고쳤다, D23). 머리 체크박스는 ra처럼 indeterminate가 없다                                                                                                                                                                                                                                         |
| BulkActionsToolbar                   | MUI Toolbar 대신 Astryx `TableSelectionToolbar`다. 선택 해제는 툴바의 해제 버튼(`ra.action.unselect`)이고 `selectAllButton`과 `children`은 `startContent`에 둔다. 고른 것이 없으면 접는 대신 그리지 않는다                                                                                                                                                                                                                         |
| ColumnsButton                        | MUI Popover 대신 Astryx `Popover`다. 작은 화면의 IconButton 전환이 없다. 선택기 자리는 id로 0.5초 동안 찾는 대신 storeKey별 자리를 구독한다                                                                                                                                                                                                                                                                                        |
| ColumnsSelector·ColumnsSelectorItem  | MUI `FieldToggle`(Switch·HTML 끌어 놓기) 대신 Astryx `List reorderable`(`createReorderable`)의 끌기 손잡이와 손잡이 키보드 이동, 표시 `CheckboxInput`, 위·아래 `IconButton`(`ra.action.move_up`/`move_down` 뒤에 `(열 이름)`, 항목마다 이름이 다르다)이다(D22·G7). 열 검색은 ra처럼 열이 5개를 넘을 때 `TextInput`이다. `diacritic` 대신 `normalize("NFD")`다. Astryx ko-KR에 없는 순서 바꾸기 문구는 `core/astryx-ko.ts`가 채운다 |

### 환경설정 편집기(M2 Task 16)

| 부품                                          | 다른 점                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin                                         | ra처럼 ra-core `CoreAdminContext`가 이미 `PreferencesEditorContextProvider`로 감싸므로 `AdminContext`를 고치지 않았다                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Configurable                                  | ra의 `Root` span(경고색 outline)과 마우스를 올릴 때만 뜨는 Popover 버튼(키보드로 닿지 않는다) 대신, 감싸는 요소 없이 편집 모드에서만 자식 앞에 형제 `IconButton`(`ra:configure`, `openButtonLabel`)을 둔다. 편집기가 열린 것은 `primary`, 아니면 `secondary`다. 자식은 늘 같은 자리라 편집 모드를 바꿔도 다시 마운트되지 않고, 편집 모드 밖의 배치(앱 바 제목의 한 줄 말줄임·잘림 툴팁, 컨테이너 여백 변수, 포커스 링)가 그대로다. Astryx `Card`는 `overflow: clip`·모서리·`--container-padding-*` 재설정이 늘 붙어 쓰지 않았다. 바깥 테두리가 없고 `RaConfigurable-*` class와 `className`은 편집 버튼에 붙는다 |
| Inspector                                     | ra의 끌어 옮기는 떠 있는 Paper(`ra.inspector.position` store) 대신 끝쪽 비모달 Astryx `Drawer`(`hasScrim={false}`, 너비 300)다(D21). 제목·지우기(`ra.action.remove`)·닫기는 `DrawerHeader`이고 닫기와 Esc는 `disable()`이다. ra의 `#inspector-toolbar` 자리는 없다                                                                                                                                                                                                                                                                                                                                              |
| InspectorButton                               | `IconButtonWithTooltip`이다. `SvgIconProps`가 없고 아이콘은 `children`으로 바꾼다                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| FieldToggle·FieldsSelector                    | MUI `Switch`와 HTML 끌어 놓기 대신 표시 `CheckboxInput`, Astryx `List reorderable`(`createReorderable`)의 끌기 손잡이·손잡이 키보드 이동, 위·아래 `IconButton`(`ra.action.move_up`/`move_down`에 항목 이름을 붙인 "위로 이동 (제목)")이다(G7, Task 15와 같다). Drawer 안에서도 동작한다. 모두 숨기기·보이기 문구 키는 ra 소스의 `ra.inspector.hideAll`·`showAll`(영어 카탈로그에 없다) 대신 카탈로그의 `ra.configurable.inspector.hideAll`·`showAll`이다                                                                                                                                                        |
| SimpleFormConfigurable·SimpleListConfigurable | preference 키(`<resource>.simpleForm`, `<resource>.SimpleList`)와 동작은 ra와 같다. 편집기 제목 키는 ra 소스의 `ra.inspector.SimpleForm.title`·`SimpleList.title` 대신 카탈로그의 `ra.configurable.SimpleForm.title`·`SimpleList.title`이다. 편집기 입력은 MUI `TextField` 대신 Astryx `TextInput`이고 `<form>`이 없어 Enter가 다음 입력으로 옮기지 않는다                                                                                                                                                                                                                                                      |
| Title·PageTitleConfigurable·PageTitleEditor   | ra처럼 `preferenceKey`가 `false`가 아니면 `PageTitleConfigurable`(기본 키 `<경로>.title`)로 그린다. List·Edit·Create·Show 화면은 ra처럼 `<resource>.list.title`·`.edit.title`·`.create.title`·`.show.title`을 준다. 편집기는 `label="title"`인 Astryx `TextInput`이다                                                                                                                                                                                                                                                                                                                                           |

### Datagrid 계열(M2 Task 17)

| 부품                                                    | 다른 점                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Datagrid                                                | ra는 DataTable과 따로 구현하지만 여기서는 필드 자식을 `DataTable.Col`로 바꿔 `DataTable`로 그린다(D14). `label`·`source`·`sortable={false}`(부품 정적 `sortable`도)→`disableSort`·`sortBy`·`sortByOrder`·`textAlign`(부품 정적 `textAlign`도)→`align`·`headerClassName`·`cellClassName`을 옮긴다. `null`·`false` 자식은 건너뛰고 Fragment는 ra처럼 열 하나다. `header`·`body`는 요소나 부품을 받는다. `optimized`면 ra처럼 `PureDatagridBody`를 쓴다. `rowSx`·`rowStyle`·`sx` 대신 DataTable의 `rowClassName`·`className`이다. 열 숨김 store 키는 DataTable의 `<resource>.datatable`과 나누지 않게 `<resource>.datagrid`를 쓴다 |
| DatagridHeader·DatagridBody·DatagridRow·DatagridLoading | `DataTableHead`·`DataTableBody`·`DataTableRow`·`DataTableLoading`을 감싸고 그 부품의 props(`children`·`className`, Body는 ra처럼 요소인 `row`, Loading은 ra와 같은 props)만 받는다. ra가 props로 넘기는 `sort`·`data`·`selectedIds`·`onToggleItem`·`rowClick`·`expand`·`hasBulkActions` 등은 DataTable 문맥에서 읽는다. 사용자 머리·몸통·행이 받는 `children`은 필드가 아니라 `DataTable.Col` 열이다                                                                                                                                                                                                                            |
| DatagridHeaderCell·DatagridCell                         | `field`와 `className`만 받는다. ra의 `sort`·`updateSort`·`isSorting`·`record`·`resource`는 문맥에서 읽는다. 정렬 기준 `sortBy`는 `DataTableHeadCell`에만 있는 내부 prop이다(`DataTable.Col`의 공개 prop이 아니다)                                                                                                                                                                                                                                                                                                                                                                                                               |
| PureDatagridBody·PureDatagridRow                        | `memo`이다. ra의 shallowEqual 비교 대신 React 기본 비교다                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| useDatagridContext                                      | ra의 `{ isRowExpandable, expandSingle }`에 `isRowSelectable`·`onToggleItem`을 더한다. 따로 문맥을 두지 않고 DataTable 문맥에서 만든다. Datagrid 밖에서는 `{}` 대신 DataTable 기본값(`expandSingle: false`)이다                                                                                                                                                                                                                                                                                                                                                                                                                  |
| DatagridConfigurable                                    | preference 키(`preferences.<key>.availableColumns`·`.omit`·`.columns`, 기본 `<resource>.datagrid`)와 동작은 ra와 같다. 편집기 제목 키는 ra 소스의 `ra.inspector.Datagrid.title` 대신 카탈로그의 `ra.configurable.Datagrid.title`이다                                                                                                                                                                                                                                                                                                                                                                                            |
| SelectColumnsButton                                     | MUI Popover 대신 Astryx `Popover`이고 안은 같은 preference 키의 `FieldsSelector`다(ra는 `FieldToggle` 목록을 직접 그린다). 그래서 ra에 없는 모두 숨기기·보이기 버튼이 있다. 작은 화면의 IconButton 전환이 없다                                                                                                                                                                                                                                                                                                                                                                                                                  |
| DatagridInput                                           | `filters`·`pagination`을 포함해 ra와 같다. 값이 아직 없으면(useInput 기본 format이 `''`) 빈 선택으로 읽는다. 뿌리는 MUI styled div 대신 `VStack`이다                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### 레이아웃·앱·인증 보조 부품(M2 Task 18)

| 부품                           | 다른 점                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MenuItemLink                   | Astryx `SideNavItem`이다. `primaryText`는 문자열만 받고(번역한다) `children`이 없다. 선택은 ra처럼 `useMatch({ path, end: to === basename + "/" })`다. 단축키는 react-hotkeys-hook 대신 작은 `useKeyboardShortcut`이 `+` 조합과 `>` 순서(1초)만 읽고 입력 칸에서는 쓰지 않는다. 누르면 항목을 누르는 대신 `to`로 옮긴다. `tooltipProps`는 받지만 쓰지 않는다(접힌 SideNav가 툴팁을 그린다). `state`·`replace` 등 LinkBase props는 넘기지 않는다 |
| ResourceMenuItem               | `state={{ _scrollToTop: true }}`를 넘기지 않는다. `primaryText`는 문자열이다                                                                                                                                                                                                                                                                                                                                                                    |
| KeyboardShortcut               | MUI `kbd` Typography와 ra의 기호표 대신 `>` 순서마다 Astryx `Kbd keys`다. 기호는 Astryx가 플랫폼마다 고른다(`mod`는 Apple에서만 ⌘). prop은 ra와 같은 `keyboardShortcut`이다                                                                                                                                                                                                                                                                     |
| SidebarToggleButton            | MUI Tooltip+IconButton 대신 Astryx `IconButton tooltip`이고 아이콘은 `ra:menu`다. AppBar에 기본으로 두지 않는다. Astryx SideNav가 자기 접기 버튼을 가진다                                                                                                                                                                                                                                                                                       |
| LoadingIndicator               | ra는 새로고침 버튼을 투명하게 둔 채 위에 스피너를 겹친다. 여기서는 요청 중이면 `Spinner`(이름 `ra.page.loading`)만, 아니면 `RefreshIconButton`만 그린다. AppBar 기본 툴바 끝에 둔다                                                                                                                                                                                                                                                             |
| ApplicationUpdatedNotification | MUI `Alert` 대신 토스트 본문 안의 `Text`와 ghost `Button`이다. `ButtonProps`·Alert props가 없다                                                                                                                                                                                                                                                                                                                                                 |
| Offline                        | `standard`는 Astryx `Banner status="warning"`이고 `icon`으로 상태 아이콘을 바꾼다. `inline`은 ra의 테두리 없는 Alert 대신 경고 `Icon`과 `Text type="supporting"`이다(ra는 아이콘을 숨긴다). MUI Alert variant(`filled`·`outlined`)가 없다                                                                                                                                                                                                       |
| Link                           | MUI Link 대신 Astryx `Link`이고 Admin의 `LinkProvider`가 ra-core `LinkBase`로 보낸다. 객체 `to`는 `pathname+search+hash` 문자열로 바꾼다. `to`·`children`·`className`·`onClick`만 받는다                                                                                                                                                                                                                                                        |
| useMediaQuery                  | MUI 대신 `useSyncExternalStore`와 `window.matchMedia`다(D15). 함수 인자는 MUI 기본 breakpoints(xs 0, sm 600, md 900, lg 1200, xl 1536)의 `up`·`down`·`between`·`only`만 받는다. 옵션은 `noSsr`뿐이고 서버·첫 hydration 값은 `false`다                                                                                                                                                                                                           |
| AuthLayout·Login               | ra의 배경 그림 Root 대신 Astryx `Center`+`Card`다. Login은 AuthLayout 안에 제목과 자식을 그린다                                                                                                                                                                                                                                                                                                                                                 |
| AuthError                      | MUI 스타일 `div`·`h1` 대신 Astryx `EmptyState`(`headingLevel={1}`)와 `/login` 링크 `Button`(`ra:lock`)이다                                                                                                                                                                                                                                                                                                                                      |
| AuthCallback·LoadingPage       | ra처럼 AdminUI의 기본 `authCallbackPage`·`loading`이다                                                                                                                                                                                                                                                                                                                                                                                          |
| LoginWithEmail                 | ra와 같은 `TextInput source="email"`·`PasswordInput`의 `LoginForm`이다. authProvider `login`은 `email ?? username`을 보낸다(D20). M1 `LoginForm` 기본 비밀번호 칸은 아직 `PasswordInput`이 아니라 `TextInput type="password"`다                                                                                                                                                                                                                 |

### 추측기(M2 Task 19)

| 부품                                         | 다른 점                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ListGuesser·ShowGuesser·EditGuesser          | 콘솔 코드의 import는 `'react-admin'` 대신 `"@/admin"`이고 따옴표는 큰따옴표다. 출력 횟수·조건(`enableLog` 기본 development, 리소스마다 한 번)과 형 대응은 ra와 같다                                                                                                                                                          |
| 출력 이름                                    | ra의 inflection `singularize` 대신 inflection 3의 흔한 규칙만 같은 순서로 쓴다: `(alias·status·bus·campus·canvas)es`→`es` 빼기, `movies`→`movie`, `(x·ch·ss·sh)es`→`es` 빼기, 자음·`qu`+`ies`→`y`, `s`가 아닌 글자 뒤 끝 `s` 빼기. 불규칙·불가산(`people`, `news` 등)은 규칙이 없어 `people`은 그대로, `news`는 `new`가 된다 |
| ListGuesserEmpty                             | MUI `Inbox` 아이콘·Typography 대신 Astryx `EmptyState`와 `ra:inbox`(lucide `Inbox`) 아이콘이다. 문구 키(`ra.guesser.empty.*`)는 ra와 같다                                                                                                                                                                                    |
| listFieldTypes·showFieldTypes·editFieldTypes | ra와 같은 키·부품·표현이다. 참조 부품에는 추측한 `reference`를 그대로 넘긴다. `image` 형은 ra처럼 대응이 없어 빠진다                                                                                                                                                                                                         |

## 테스트

- Vitest global setup이 실제 목을 띄우고 `mockBaseUrl`을 준다. 화면층 테스트는 jsdom에서 실제 provider로 그린다.
- E2E 19개는 목(4111)과 운영 admin(3101)에서 인증 5개·글 6개·실시간 1개·사용자 3개·역할 2개·감사 로그 1개·파일 1개를 확인한다. [E2E 규칙](../e2e/AGENTS.md)을 따른다.

## 실행과 이미지

- 환경 예시의 API·실시간 주소는 목(4011)이다. `pnpm dev`는 HTTP loopback의 이 주소일 때 목도 시작하고, 실제 백엔드 주소면 admin만 시작한다.
- `pnpm build`에는 비밀이 필요 없다. 환경 스키마는 BFF·proxy가 처음 환경을 읽을 때 확인한다.
- Docker 이미지는 `NEXT_OUTPUT=standalone`으로 빌드하고 `node server.js`, 포트 3001, UID/GID 10001로 실행한다. API·APP·실시간 URL과 세션 비밀은 실행 때 넘긴다. 일반 운영·E2E는 `next start`다.
