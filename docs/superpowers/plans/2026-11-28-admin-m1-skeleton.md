# admin M1: 뼈대 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `templates/nextjs-admin`을 ra-core + Astryx 구조로 다시 세운다. 범위는 다음과 같다.

- BFF 프록시와 세션
- dataProvider·authProvider·i18nProvider
- 레이아웃과 로그인
- posts 골든 화면에 필요한 부품
- 목 대상 E2E와 템플릿 check

UI와 무관한 공유 원본은 web과 같이 받고, shadcn UI는 받지 않는다(설계 §7.7).

**Architecture:**

- 앱 구조
  - Next App Router의 선택적 catch-all 페이지 하나가 클라이언트에서만 `<Admin>`을 띄운다. 라우팅은 ra-core(react-router)가 맡는다.
  - 서버 쪽 Next 코드는 세 가지만 맡는다.
    - `src/proxy.ts`: 세션을 갱신한다.
    - `src/app/bff/api/[...path]`: 허용 목록에 있는 계약 경로만 통과시키는 프록시다.
    - `src/app/bff/session`: 로그인·로그아웃·현재 사용자를 다룬다.
- 화면층과 provider
  - 화면층은 `src/admin/`(진입점 `@/admin`)에 Astryx로 짠다. react-admin 5.15.7과 같은 이름·props를 낸다.
  - provider는 `src/providers/`, 리소스는 `src/resources/<name>/`에 둔다.
- git 기록에서 되살리는 것과 새로 쓰는 것
  - 되살린다: 예전 admin(`bb723db~1:templates/nextjs-admin`)의 UI와 무관한 하네스·설정.
  - 새로 쓴다: UI, 리소스, 예전 리소스 통합 테스트.

**Tech Stack:**

- 기반: Next 16.3.8, React 19.3.0
- ra-core 계열: ra-core 5.15.7, ra-i18n-polyglot 5.15.7, ra-language-english 5.15.7
- ra-core peer: react-router 7.18.7, react-router-dom 7.18.7, @tanstack/react-query 5.108.4, react-hook-form 7.92.0
- Astryx: @astryxdesign/core 0.7.17, @astryxdesign/theme-neutral 0.7.17, @stylexjs/stylex 0.19.2, @astryxdesign/cli 0.7.17(dev)
- 테스트: Vitest 5, Testing Library, Playwright 1.63

**Spec:** `docs/superpowers/specs/2026-11-28-nextjs-admin-astryx-design.md` §10 항목 1과 §7 전부, §9.1, §9.4

## Global Constraints

- 템플릿은 저장소의 다른 폴더를 참조하지 않는다. 템플릿 코드·테스트가 `../../`로 저장소 파일을 읽지 않는다.
- 공유 코드는 `shared/nextjs/`(또는 Task 1이 만드는 `shared/nextjs-web/`)만 고친 뒤 `pnpm sync`한다. 새 원본은 이 순서로 맞춘다(`scripts/src/sync/README.md`).
  1. `git add`
  2. `pnpm sync`
  3. `pnpm fix:shared <파일...>`
  4. `pnpm sync`
- `contract/openapi.yaml`, `**/generated/**`, `src/lib/api/schema.d.ts`는 직접 고치지 않는다. 계약은 M1에서 바꾸지 않는다.
- `.env`는 읽거나 출력하지 않는다. 키는 `.env.example`에서 본다.
- Docker가 필요한 확인(이미지 빌드, FastAPI·NestJS E2E)은 PR CI에서만 한다. 개발 compose 프로젝트 `fastapi`·`joon`·`nestjs`와 그 볼륨은 쓰거나 내리지 않는다.
- FastAPI·NestJS 템플릿, create CLI, `admin-e2e` 실행기, 공통 의존성 검사(`scripts/src/verify-templates/dependencies.ts`)는 M1에서 건드리지 않는다(M3). 다만 web과 겹치는 의존성의 버전은 Task 2에서 web과 같게 맞춘다.
- 버전은 모두 정확히 고정한다(`^`·`~` 금지). 템플릿 `pnpm-workspace.yaml`은 `minimumReleaseAge: 1440`과 `overrides.typescript: 6.0.3`을 유지한다.
- 포트(R8): dev 3001, 단독 목 4011, E2E web 3101과 목 4111. `app.config.json`이 원본이다.
- 1:1 규칙(§6.2): 이름·props·기본값·동작은 react-admin 5.15.7과 같다. MUI 전용 props(`sx`, MUI 테마)는 받지 않고 `className`을 받는다. 다른 점은 Task 14의 `docs/architecture.md` 표에 적는다. props가 헷갈리면 `https://marmelab.com/react-admin/<Name>.html`이나 `marmelab/react-admin` v5.15.7의 `packages/ra-ui-materialui/src`를 본다.
- Astryx 사용법은 추측하지 않는다. 컴포넌트를 쓰기 전에 `pnpm exec astryx component <Name>`으로 props를 확인한다. 화면 코드에는 원시 `<div>`/`<span>`, `style`, 가져온 CSS, 하드코딩한 색·px가 없다(Task 3이 린트로 강제한다).
- 공유 로딩 문구 검사(`scripts/check/loading-copy.ts`)는 `.tsx`의 문자열과 `messages/*.json`에서 `loading`·`로딩 중`·`불러오는 중`을 막는다. 그래서 `ra.page.loading` 같은 번역 키 상수는 `.ts` 파일에 둔다. 한국어 문구는 "진행 중"처럼 쓴다.
- 커밋 규칙
  - Conventional Commits를 따른다. type·scope는 영어, 요약·본문은 한국어다.
  - AI를 언급하는 trailer를 붙이지 않는다. 작성자는 `builder-shin <root.jwshin@gmail.com>`이다.
  - main에 직접 커밋하지 않는다.
- 각 Task는 끝에 템플릿 check와 루트 `pnpm check`를 통과시킨 뒤 커밋한다. Task 2부터 템플릿이 있으므로 둘 다 돌린다.
  - `pnpm --dir templates/nextjs-admin check`는 성공하면 한 줄을 출력한다.
  - 루트 `pnpm check`는 성공하면 한 줄을 출력한다.

## 결정 (설계가 빌더에게 맡긴 것)

| #   | 항목                     | 결정                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | 공유 원본 나누기(§7.7)   | 덮어 놓기는 원본 전체를 모든 대상에 복사한다. sync가 `managedFiles`를 다시 계산하므로 대상별로 빼는 방법이 없다. 그래서 web 전용 UI 20개(`src/components/**` 19개와 `src/lib/utils.ts`)를 새 원본 `shared/nextjs-web/`으로 옮긴다. 그 대상은 web 하나다. `shared/nextjs`의 나머지 128개는 web과 admin이 같이 받는다. `scripts/skills/sources.json`은 shadcn을 담고 있어 공유에서 빼고 앱 소유로 돌린다(web 사본은 그대로 둔다)                 |
| D2  | 세션 갱신 위치           | 공유 테스트 `scripts/refresh-address.integration.test.ts`가 앱의 `src/proxy.ts`를 import해 갱신을 검사한다. 그래서 갱신은 `src/proxy.ts`(Next proxy)가 한다. 만료 60초 전에 갱신한다(예전 admin과 같다). BFF route는 갱신하지 않고 proxy가 바꾼 요청 쿠키를 읽는다. 페이지 요청은 리디렉션하지 않는다. 로그인 화면 이동은 ra-core `checkAuth`가 맡는다                                                                                   |
| D3  | 로케일                   | URL에 로케일 접두사를 두지 않는다. 현재 로케일은 ra-core store(`locale`)가 정하고 기본은 ko다(R14). dataProvider·authProvider는 `Accept-Language: ko\|en`을 보내고, BFF는 그 값을 백엔드에 그대로 전달한다. next-intl은 공유 서버 코드의 타입·`routing` 때문에 의존성으로만 남긴다                                                                                                                                                         |
| D4  | 메시지 형식              | `messages/{ko,en}.json`(앱)은 polyglot 형식(`%{x}`)이고 ra-core만 읽는다. 공유 카탈로그(`messages/shared`, ICU `{x}`)는 i18nProvider가 불러올 때 `{x}`→`%{x}`로 바꾼다. ICU 복수형·select가 남으면 테스트가 실패한다                                                                                                                                                                                                                      |
| D5  | 로그인 필드              | react-admin `LoginForm`과 같이 `username`·`password`를 쓴다. authProvider가 `username`을 이메일로 보낸다. 라벨은 앱 카탈로그가 `ra.auth.username`을 "이메일"/"Email"로 덮어 바꾼다                                                                                                                                                                                                                                                         |
| D6  | 테마                     | `@astryxdesign/theme-neutral` 하나를 `astryx theme add neutral`로 붙인다. Astryx 테마는 라이트·다크를 함께 가지므로 `ToggleThemeButton`은 항상 보인다(MUI와 다른 점). 모드는 ra-core store 키 `theme`(`"light"\|"dark"`)에 두고, 값이 없으면 `system`이다                                                                                                                                                                                  |
| D7  | 리소스 선언              | `src/providers/resource.ts`의 `ResourceDeclaration`(이름, 허용 정렬, ra 필터 키→계약 필터 키, 관계, 쓰기 필드, 동작별 권한 코드)을 둔다. 선언에 없는 정렬·필터 키는 보내지 않고 조용히 버린다. URL을 손으로 고쳐 화면이 깨지는 일을 막기 위해서다                                                                                                                                                                                       |
| D8  | 관계 펼치기              | to-one `author`는 `authorId`로 펼친다. to-many는 끝의 `s`를 뗀 단수에 `Ids`를 붙인다(`roles`→`roleIds`). 쓰기 필드 목록에 있는 관계 키만 `relationships`로 보낸다                                                                                                                                                                                                                                                                          |
| D9  | 일괄 처리                | `updateMany`·`deleteMany`는 차례로 한 건씩 부르고, 첫 실패에서 멈춰 그 오류를 던진다                                                                                                                                                                                                                                                                                                                                                      |
| D10 | 실시간 `me.updated`      | M2로 미룬다. `checkAuth`가 화면을 옮길 때마다 `/bff/session`을 다시 읽으므로 권한 변경은 다음 이동에서 반영된다. 티켓·소켓 연결은 posts 골든과 상관이 없다                                                                                                                                                                                                                                                                                 |
| D11 | 디자인 강제(§9.4)        | ESLint `no-restricted-syntax`·`no-restricted-imports`로 강제한다. 대상은 `src/admin/**`, `src/resources/**`(테스트 제외)다. Astryx CSS import는 `src/app/globals.css` 한 곳만 허용한다. `astryx doctor --built .`은 경고만 내므로 check 단계로는 쓰지 않고, Task 14에서 한 번 돌려 경고를 고친다                                                                                                                                         |
| D12 | users 참조               | posts의 작성자는 `ReferenceField reference="users" link={false}`로 보인다. users는 화면 없는 `<Resource name="users" recordRepresentation>`로만 등록한다(M2에서 화면을 더한다)                                                                                                                                                                                                                                                            |
| D13 | 루트 CI                  | 템플릿 check·목 E2E·이미지 빌드를 도는 `nextjs-admin` 작업 하나를 M1에서 되살린다. 백엔드 E2E·create 작업은 M3에서 한다                                                                                                                                                                                                                                                                                                                   |
| D14 | Astryx 한국어            | Astryx 내부 문구(`Pagination`·`Table` 등)는 `@astryxdesign/core/locales/`에 한국어 모듈(`ko*.generated.js`)이 있으면 `InternationalizationProvider`에 넘긴다. 없으면 Astryx 기본 영어 문구를 쓰고, 그 사실을 `docs/stack.md`에 적는다                                                                                                                                                                                                     |
| D15 | 프록시 허용 목록(M1)     | `/posts`(GET·POST), `/posts/{id}`(GET·PATCH·DELETE), `/users`(GET), `/users/{id}`(GET)만 연다. `/me`·`/sessions`는 `/bff/session`이 직접 다룬다. 나머지 리소스는 M2에서 연다                                                                                                                                                                                                                                                               |

## Review Focus

1. **토큰이 브라우저 JavaScript로 새는 것:**
   - 위험: `/bff/session` 응답 본문이나 쓰기 가능한 쿠키로 access/refresh 토큰이 나간다.
   - 테스트: Task 5 `관리자는 로그인하면 httpOnly 쿠키와 토큰 없는 사용자 정보를 받는다`, Task 13 E2E `세션 쿠키는 httpOnly라 페이지 스크립트가 읽지 못한다`.
2. **프록시의 CSRF:**
   - 위험: 다른 출처에서 쿠키가 붙은 POST·PATCH·DELETE가 백엔드까지 간다. `Origin`이 없는 요청도 막아야 한다.
   - 테스트: Task 4 `Origin이 다르거나 없으면 상태 변경 요청을 403으로 막는다`, Task 5 `Origin이 다르면 로그인·로그아웃을 403으로 막는다`, Task 13 E2E `다른 출처의 상태 변경 요청은 403이다`.
3. **허용 목록 우회:**
   - 위험: `posts/%2e%2e/sessions`, `posts/a%2Fb`처럼 인코딩한 점·슬래시, 빈 구간, 목록 밖 경로로 계약 밖 백엔드 경로에 닿는다.
   - 테스트: Task 4 `인코딩한 점·슬래시와 빈 구간은 404다`, `허용 목록 밖 경로는 404, 메서드가 다르면 405다`.
4. **목록을 보는 도중 갱신이 실패하는 것:**
   - 위험: refresh 토큰이 만료되거나 재사용으로 거절되면 proxy가 쿠키를 지운다. 이때 다음 BFF 요청이 401을 주고, authProvider가 로그인 화면으로 보내야 한다. 화면이 빈 표로 멈추면 안 된다.
   - 테스트: Task 4 `갱신이 실패하면 요청과 응답에서 세션 쿠키를 지운다`, Task 8 `checkError는 401이면 기억한 사용자를 지우고 거절하고 403은 통과시킨다`.
5. **관리 권한 없는 로그인:**
   - 위험: member 계정으로 로그인하면 발급된 백엔드 세션이 남거나, 쿠키가 쓰여 다음 요청이 통과한다.
   - 테스트: Task 5 `admin:access가 없으면 발급 세션을 폐기하고 쿠키를 쓰지 않는다`(member의 활성 세션 수가 그대로인지 본다), Task 13 E2E `관리 권한이 없는 계정은 로그인하지 못하고 세션 쿠키가 남지 않는다`.

---

### Task 0: 브랜치 준비

- [ ] **Step 1:** `git status`가 깨끗하고 현재 브랜치가 `feat/nextjs-admin`인지 확인한다.
- [ ] **Step 2:** `git var GIT_AUTHOR_IDENT`와 `git var GIT_COMMITTER_IDENT`가 `builder-shin <root.jwshin@gmail.com>`로 시작하는지 확인한다.

### Task 1: 공유 원본에서 web 전용 UI를 떼어 낸다 (§7.7)

**Files:**
- Create: `shared/nextjs-web/`. 아래 20개를 같은 상대 경로로 `git mv`한다.
  - `src/components/` 바로 아래 5개: `common.test.tsx`, `error-boundary.tsx`, `locale-switcher.tsx`, `spinner.tsx`, `submit-button.tsx`
  - `src/components/ui/` 14개: `badge.tsx`, `button.tsx`, `checkbox.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `label.tsx`, `select.tsx`, `sheet.tsx`, `skeleton.tsx`, `table.tsx`, `tabs.tsx`, `resource-primitives.test.tsx`, `tabs.test.tsx`
  - `src/lib/utils.ts`
- Delete: `shared/nextjs/scripts/skills/sources.json`. `templates/nextjs/scripts/skills/sources.json`은 앱 파일로 남긴다.
- Modify: `shared/nextjs/scripts/check/skills.test.ts`. shadcn 전용 테스트를 모든 공식 skill에 대한 테스트로 바꾼다.
- Modify: `scripts/shared-assets.json`
  - 21개 경로(위 20개와 `scripts/skills/sources.json`)를 `shared/nextjs` 항목의 `managedFiles`와 nextjs 대상의 `managedFiles`에서 뺀다.
  - `{ "source": "shared/nextjs-web", "mode": "overlay", "targets": [{ "template": "nextjs", "path": "." }] }` 항목을 `shared/nextjs` 항목 바로 뒤에 더한다.
- Modify: `scripts/src/sync/fix-nextjs.mjs`(두 원본을 받는다), `scripts/test/sync/fix-nextjs.test.ts`
- Modify: `scripts/test/sync/shared-nextjs.test.ts`
- Modify(문서):
  - `scripts/src/sync/README.md`: 덮어 놓기 항목 예시에 두 원본을 쓴다. 앱 계약 표에 `scripts/skills/sources.json`을 더한다.
  - `docs/harness/standard.md` 139행: 대상을 "`shared/nextjs`는 web·admin, `shared/nextjs-web`은 web"으로 고친다.
  - 루트 `AGENTS.md`의 구조 표: `shared/nextjs/` 행 설명을 "UI와 무관한 Next.js 공통 코드"로 바꾸고 `shared/nextjs-web/` 행을 더한다.
  - 루트 `AGENTS.md`의 규칙: "Next.js 공유 사본" 규칙에 두 원본을 적는다.

**Interfaces:**
- Produces:
  - 덮어 놓기 원본이 둘이 된다. `shared/nextjs`의 대상은 지금 nextjs이고 Task 2에서 nextjs-admin이 더해진다. `shared/nextjs-web`의 대상은 nextjs다.
  - 공유 코드가 import하는 고정 앱 파일 목록(`appFiles`)에 `scripts/skills/sources.json`이 더해진다.
  - `pnpm fix:shared`는 `shared/nextjs/**`와 `shared/nextjs-web/**`를 모두 받는다. 두 원본 모두 `templates/nextjs`의 ESLint·Prettier 문맥으로 고친다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `scripts/test/sync/shared-nextjs.test.ts`에 테스트를 하나 더한다.
  - `공통 원본은 web 전용 UI를 가져오지 않는다`: `shared/nextjs`의 `.ts·.tsx·.mjs`를 `ts.preProcessFile`로 읽는다. 아래 패턴에 맞는 import가 하나도 없어야 한다(`[]`).
    - `/^(@\/components\/|(\.\.?\/)+components\/|\.\/ui\/)/`
    - `@/lib/utils`, 상대 경로 `utils`
    - `lucide-react`, `class-variance-authority`, `cn`
    - `/^@base-ui\//`, `/^tailwind/`
  - `appFiles` 배열에 `"scripts/skills/sources.json"`을 더한다(정렬 순서를 지킨다).
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir scripts test test/sync/shared-nextjs.test.ts`가 두 테스트 모두 FAIL이어야 한다.
- [ ] **Step 3: 앱 소유 이전 순서대로 옮긴다(sync README "공유 파일을 앱 소유로 돌리는 순서").**
  1. `scripts/shared-assets.json`에서 21개 경로를 항목·nextjs 대상의 `managedFiles`에서 뺀다.
  2. `git mv`로 20개를 `shared/nextjs-web/`에 옮기고, `git rm shared/nextjs/scripts/skills/sources.json`을 한다.
  3. 새 항목을 더하고 `git add shared/nextjs-web scripts/shared-assets.json`을 한다.
- [ ] **Step 4: skills 테스트를 일반화한다.** `package.json을 export하지 않는 shadcn도 프로젝트 안에서 찾는다` 테스트를 `모든 공식 skill 패키지를 프로젝트 안에서 찾는다`로 바꾼다. 내용은 다음과 같다.
  - `for (const source of officialSkills) expect(installedSkill(root, source).version).toBe(source.version);`
  - 그 뒤 `checkOfficialSkills(root, readProjectFiles(root))`가 `[]`다.
- [ ] **Step 5: `fix-nextjs.mjs`를 고친다.**
  - 원본 목록을 `["shared/nextjs", "shared/nextjs-web"]`으로 둔다.
  - 인자 경로가 둘 중 어디에 속하는지 보고, 그 원본의 `overlayFiles`로 검증한다.
  - 문맥 경로는 둘 다 `templates/nextjs/<file>`이다.
  - 거절 문구는 "`shared/nextjs`·`shared/nextjs-web`의 일반 소스만 고른다"로 바꾼다.

  `fix-nextjs.test.ts`에 테스트 `web 전용 원본도 web 문맥으로 고친다`를 더한다. fixture에 `shared/nextjs-web/src/lib/utils.ts`를 두고, 자동 수정이 원본에만 쓰이는지 본다.
- [ ] **Step 6: 동기화한다.**
  - `pnpm sync`를 돌린다. 출력에 `shared/nextjs-web → templates/nextjs/.`가 있고 `사본 삭제` 줄은 없어야 한다.
  - 이어서 `git status --short templates/nextjs`가 빈 출력이어야 한다(web 바이트가 그대로다).
- [ ] **Step 7: 문서를 고친다.** Files의 문서 네 곳이다.
- [ ] **Step 8: 통과를 확인한다.** 아래가 모두 PASS여야 한다.
  - `pnpm --dir scripts test test/sync`
  - `pnpm --dir templates/nextjs check`
  - `pnpm check`
- [ ] **Step 9: 커밋한다.** 메시지는 `refactor(shared): web 전용 UI 원본을 shared/nextjs-web으로 분리`다.

### Task 2: 템플릿 뼈대를 되살리고 의존성·Astryx를 붙인다

**Files:**
- Restore(`git checkout bb723db~1 -- templates/nextjs-admin/<경로>`): 아래 앱 소유 파일을 되살린다.
  - 루트 설정: `.betterleaks.toml`, `.dockerignore`, `.env.example`, `.gitignore`, `.mcp.json`, `.prettierrc.json`, `.prettierignore`, `CLAUDE.md`, `Dockerfile`, `app.config.json`, `template.json`
  - 도구 설정: `eslint.config.mjs`, `lefthook.yml`, `next.config.ts`, `playwright.config.ts`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `tsconfig.check.json`, `tsconfig.json`, `vitest.config.ts`, `public/.gitkeep`
  - Claude 설정: `.claude/settings.json`, `.claude/skills/next-dev-loop/`, `.claude/skills/playwright-cli/`, `.github/workflows/ci.yml`
  - E2E: `e2e/AGENTS.md`, `e2e/CLAUDE.md`, `e2e/targets/app.ts`, `e2e/fixtures.ts`
  - 스크립트: `scripts/check/steps.ts`, `scripts/lint/app.mjs`, `scripts/test/e2e-app.ts`, `scripts/test/admin-fixture.ts`, `scripts/test/mock.global-setup.ts`
  - 하네스 테스트: `scripts/admin-target.test.ts`, `scripts/admin-seed-options.test.ts`, `scripts/admin-target.integration.test.ts`
  - 앱 코드: `src/lib/env.ts`, `src/lib/session/routes.ts`, `src/proxy.ts`(Task 4에서 바꾼다)
  - 문서: `docs/recipes/change-contract.md`, `docs/stack.md`
- 되살리지 않는다: `components.json`, `postcss.config.mjs`, `.claude/skills/shadcn/`, `.claude/skills/add-resource/`, `src/app`·`src/components`·`src/resources`·`src/lib/admin`·`src/lib/resources`, `scripts/gen-resource/`, 리소스·액션 통합 테스트, `scripts/check/{register-resources.mjs,resource-messages.ts,server-marker.mjs}`, `scripts/test/{intl-fixture,resource-fixture}.ts`, `pnpm-lock.yaml`
- Create:
  - `scripts/skills/sources.json`: web 사본에서 `next-dev-loop`·`playwright-cli` 두 항목만 남긴다.
  - `messages/ko.json`·`messages/en.json`: `{ "app": { "title": "관리" } }`와 `{ "app": { "title": "Admin" } }`
  - `AGENTS.md`(초안), `README.md`(초안)
  - `src/app/layout.tsx`, `src/app/[[...rest]]/page.tsx`(임시로 `null`을 렌더)
- Modify:
  - `package.json`: 의존성은 아래 Interfaces와 같다. `gen:resource` 스크립트를 뺀다.
  - `e2e/fixtures.ts`: 예전 `login` 함수를 지운다(Task 13에서 다시 쓴다).
  - `.prettierignore`: `.claude/skills/shadcn/`을 지우고 `src/astryx-themes.ts`를 더한다.
  - `scripts/check/steps.ts`: `resource-messages` 단계를 뺀다. 결과가 web의 `steps.ts`와 같아진다.
  - `scripts/lint/app.mjs`: 예전 resource·registry 정책을 지우고 빈 `architectureConfig(root)` 호출만 남긴다(Task 3에서 채운다).
  - `vitest.config.ts`: `server.deps.inline`은 그대로 둔다.
- Modify(저장소): `scripts/shared-assets.json`
  - `.gitattributes`, `.editorconfig`, `contract/mock`, `contract/typespec`, `contract/openapi.yaml`, `docs/conventions/jsonapi.md`, `docs/conventions/error-codes.md` 항목에 `{ "template": "nextjs-admin", "path": <web과 같은 경로> }`를 더한다.
  - `shared/nextjs` 항목에 `{ "template": "nextjs-admin", "path": "." }`를 더한다. `managedFiles`는 sync가 채운다.
- Generated by CLI: `pnpm-lock.yaml`, `src/astryx-themes.ts`(`astryx theme add neutral`), `AGENTS.md`의 `<!-- ASTRYX:START -->…<!-- ASTRYX:END -->` 블록

**Interfaces:**
- Produces:
  - `package.json` `dependencies`:
    - Astryx: `@astryxdesign/core 0.7.17`, `@astryxdesign/theme-neutral 0.7.17`, `@stylexjs/stylex 0.19.2`
    - ra-core 계열: `ra-core 5.15.7`, `ra-i18n-polyglot 5.15.7`, `ra-language-english 5.15.7`
    - ra-core peer: `@tanstack/react-query 5.108.4`, `react-hook-form 7.92.0`, `react-router 7.18.7`, `react-router-dom 7.18.7`
    - web과 같은 것: `jose 6.2.12`, `next 16.3.8`, `next-intl 4.14.7`, `openapi-fetch 0.17.0`, `react 19.3.0`, `react-dom 19.3.0`, `server-only 0.0.1`, `socket.io-client 4.8.4`, `zod 4.6.5`
  - `devDependencies`: web과 같은 것에서 `@tailwindcss/postcss`, `postcss`, `shadcn`, `tailwindcss`를 빼고 `@astryxdesign/cli 0.7.17`을 더한다. web에서 뺀 dependencies는 `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `react-markdown`, `remark-gfm`, `tw-animate-css`다.
  - 템플릿 명령: `setup`, `dev`, `build`, `start`(`next start --port 3001`), `check`, `check:generated`, `fix`, `test`, `test:e2e`, `gen`, `skills:sync`, `tool`
  - 쿠키 이름은 `app.config.json`의 `"app": "admin"`에서 나온다. 개발은 `admin-session`, 운영은 `__Host-admin-session`이다(R9).

- [ ] **Step 1: 파일을 되살린다.** Files의 Restore 목록을 `git checkout bb723db~1 -- …`로 되살린다. 되살린 `app.config.json`이 `{"app":"admin","ports":{"dev":3001,"mock":4011,"e2e":3101,"e2eMock":4111}}`인지 확인한다.
- [ ] **Step 2: 공유 사본을 받는다.**
  - `scripts/shared-assets.json`에 Files의 대상들을 더하고 `pnpm sync`를 돌린다.
  - 출력에 `shared/nextjs → templates/nextjs-admin/.`이 있어야 한다.
  - `test -e templates/nextjs-admin/src/components; echo $?`가 `1`이어야 한다(UI가 들어오지 않았다).
- [ ] **Step 3: 의존성을 바꾸고 설치한다.**
  - `package.json`을 Interfaces대로 고친다.
  - `pnpm --dir templates/nextjs-admin install`을 돌린다(minimumReleaseAge 위반이 없어야 한다).
  - 겹치는 의존성의 버전이 web과 같은지 확인한다. 아래 명령은 `same`을 출력해야 한다.

  ```sh
  node -e 'const all=p=>({...p.dependencies,...p.devDependencies});const W=all(require("./templates/nextjs/package.json")),A=all(require("./templates/nextjs-admin/package.json"));const bad=Object.keys(A).filter(k=>k in W&&W[k]!==A[k]);console.log(bad.length?bad.join(","):"same")'
  ```
- [ ] **Step 4: Astryx를 붙인다.** `templates/nextjs-admin`에서 다음을 돌린다.
  1. `pnpm exec astryx theme add neutral`: `src/astryx-themes.ts`가 생긴다.
  2. `pnpm exec astryx init --features agents --agent codex`: CLAUDE.md가 아니라 AGENTS.md에만 쓴다. CLAUDE.md는 `@AGENTS.md` 한 줄을 지켜야 한다.

  그다음 AGENTS.md에서 ASTRYX 블록의 바로 앞뒤에 `<!-- prettier-ignore-start -->`와 `<!-- prettier-ignore-end -->`를 둔다. Prettier는 이 블록의 들여쓰기를 망가뜨리고, init은 블록 밖의 글은 바꾸지 않는다. 블록은 손으로 고치지 않는다(§7.6).
- [ ] **Step 5: 최소 앱을 쓴다.**
  - `src/app/layout.tsx`는 `<html lang="ko" suppressHydrationWarning><body>{children}</body></html>`이다.
  - `src/app/[[...rest]]/page.tsx`는 `export default function Page() { return null; }`다.
  - AGENTS.md 초안: 명령 표, 구조 표, "고정 앱 계약" 표(예전 내용에 `scripts/skills/sources.json` 추가), ASTRYX 블록. 의미 있는 줄은 200줄 이하다.
  - README.md 초안: 한 단락과 명령 세 줄(setup·dev·check).
- [ ] **Step 6: 통과를 확인한다.**
  - `pnpm --dir templates/nextjs-admin check`가 성공 한 줄이어야 한다. 되살린 공유 테스트(세션·갱신·proxy·i18n·harness·skills)도 여기서 돈다.
  - 루트 `pnpm check`가 PASS다. `check:templates`가 nextjs-admin 구조·사본·지침을 통과해야 한다.
- [ ] **Step 7: 커밋한다.** 메시지는 `feat(nextjs-admin): ra-core·Astryx admin 템플릿 뼈대 복원`이다.

### Task 3: 디자인 안티목표와 계층 방향을 린트로 강제한다 (§9.4, D11)

**Files:**
- Create: `scripts/lint/design.mjs`
- Modify:
  - `scripts/lint/app.mjs`: elements·policies를 채운다.
  - `eslint.config.mjs`: `designConfig()`를 더한다. `src/astryx-themes.ts`를 `globalIgnores`에 더한다.
- Test: `scripts/lint/admin.test.ts`. 예전 파일 이름을 다시 쓰고, 방식은 예전과 같이 임시 폴더 fixture에 ESLint 인스턴스를 돌린다.

**Interfaces:**
- Produces:
  - `designConfig(): import("eslint").Linter.Config`. `files: ["src/admin/**/*.{ts,tsx}", "src/resources/**/*.{ts,tsx}"]`, `ignores: ["**/*.test.{ts,tsx}"]`다.
    - `no-restricted-syntax`(error)
      - `JSXOpeningElement[name.name=/^(div|span)$/]`
      - `JSXAttribute[name.name='style']`
      - `Literal[value=/#[0-9a-fA-F]{3,8}\b/]`
      - `Literal[value=/\b\d+(\.\d+)?px\b/]`
      - 같은 두 패턴의 `TemplateElement[value.raw=…]`
    - `no-restricted-imports`(error): `patterns: [{ group: ["*.css"], message: "CSS는 src/app/globals.css에서만 가져온다." }]`
    - 메시지는 "원시 <div>/<span> 대신 Astryx 컴포넌트를 쓴다"처럼 고칠 방법을 말한다.
  - `appArchitectureConfig(root)`
    - `serverFiles`: `/\/src\/(?:bff\/|app\/bff\/)/`
    - `elements`
      - `{ type: "admin", pattern: "src/admin" }`
      - `{ type: "providers", pattern: "src/providers" }`
      - `{ type: "bff", pattern: "src/bff" }`
      - `{ type: "resource", pattern: "src/resources/*", capture: ["name"] }`
      - `{ type: "registry", pattern: "src/resources" }`
    - `policies`(위반 메시지는 괄호 안과 같다)
      - admin은 providers·bff·resource·registry·app·lib를 가져오지 않는다("화면층은 앱 코드에 의존하지 않는다").
      - providers는 admin·resource·registry·app·bff를 가져오지 않는다. 다만 `@/lib/api/schema` 타입은 허용한다.
      - resource는 다른 resource와 app·bff를 가져오지 않는다. admin·providers는 허용한다.
      - app은 registry를 `src/resources/index.ts`로만 가져온다.
      - 클라이언트 계층(admin·providers·resource)은 `src/lib/session/**`, `src/lib/api/{client,request-client,session-client}.ts`, bff를 가져오지 않는다("토큰을 다루는 서버 모듈이다").

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `scripts/lint/admin.test.ts`에 다음을 넣는다.
  - `화면 코드의 원시 div·span·style·색·px·CSS import를 막는다`
    - `src/admin/x.tsx`에 `<div/>`, `<span/>`, `style={{}}`, `"#fff"`, `"12px"`, `import "./x.css"`를 각각 넣는다. 위반 메시지가 정확히 하나씩 나와야 한다.
    - `src/resources/posts/x.tsx`의 `<span/>`도 막혀야 한다.
  - `테스트 파일과 app 껍데기는 디자인 규칙 밖이다`: `src/admin/x.test.tsx`의 `<div/>`와 `src/app/globals.css` import는 오류가 0개다.
  - `계층 방향을 어기면 막는다`
    - `src/admin/a.tsx`가 `@/providers/p`를 가져오면 실패한다.
    - `src/providers/p.ts`가 `@/admin`을 가져오면 실패한다.
    - `src/resources/posts/a.tsx`가 `@/resources/users/b`를 가져오면 실패한다.
    - `src/resources/posts/a.tsx`가 `@/lib/session/cookie`를 가져오면 실패한다.
    - `src/resources/posts/a.tsx`가 `@/admin`을 가져오는 것은 통과한다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run scripts/lint/admin.test.ts`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.** `designConfig`와 정책을 쓰고 `eslint.config.mjs`의 `appArchitectureConfig` 뒤에 `designConfig()`를 넣는다.
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): 원시 요소·CSS·하드코딩 값과 계층 방향 린트`다.

### Task 4: 세션 갱신 proxy와 `/bff/api` 허용 목록 프록시 (§7.2, D2, D15)

**Files:**
- Modify(교체): `src/proxy.ts`
- Create:
  - BFF 모듈: `src/bff/errors.ts`, `src/bff/origin.ts`, `src/bff/locale.ts`, `src/bff/routes.ts`, `src/bff/api.ts`. 모두 `import "server-only"`로 시작한다.
  - route: `src/app/bff/api/[...path]/route.ts`
- Test:
  - 단위: `src/bff/routes.test.ts`, `src/bff/origin.test.ts`
  - proxy: `scripts/admin-proxy.test.ts`. 가짜 API 서버를 쓰며 `scripts/refresh-address.integration.test.ts`와 같은 방식이다.
  - 실제 목: `scripts/bff-api.integration.test.ts`. vitest global setup의 `inject("mockBaseUrl")`을 쓴다.

**Interfaces:**
- Consumes:
  - 공유 세션: `unsealSession`, `sessionCookie`, `sessionCookieName`, `expiredSessionCookie`(`@/lib/session/cookie`), `refreshSession`(`@/lib/session/refresh`)
  - 공유 API·환경: `clientIpFromHeaders`(`@/lib/api/client-ip`), `getEnv`(`@/lib/env`), `ApiPaths`(`@/lib/api/paths`), `components`(`@/lib/api/schema`)
- Produces:
  - `src/proxy.ts`: `export default async function proxy(request: NextRequest): Promise<NextResponse>`와 `export const config = { matcher: ["/((?!_next|_vercel|icon\\.svg|favicon\\.ico|robots\\.txt).*)"] }`
    - 세션이 없는데 쿠키가 있으면, 요청 헤더에서 쿠키를 빼고 응답에 `expiredSessionCookie()`를 싣는다.
    - 만료까지 60000ms 이상 남았으면 `NextResponse.next()`다.
    - 그보다 적게 남았으면 `refreshSession(refreshToken, requestLocale(request), clientIp)`를 부른다.
      - 성공하면 요청 쿠키를 새 값으로 바꿔 `NextResponse.next({ request: { headers } })`로 보내고, 응답에 새 쿠키와 `Cache-Control: no-store`를 싣는다.
      - 실패하면 요청·응답 모두에서 세션 쿠키를 지운다.
    - 어떤 경우에도 `location`을 붙이지 않는다.
  - `requestLocale(request: Request): "ko" | "en"`: `Accept-Language`의 첫 언어 태그가 `en`으로 시작하면 `"en"`, 아니면 `"ko"`다.
  - `isSameOrigin(request: Request, appUrl: string): boolean`: `Origin` 헤더가 `new URL(appUrl).origin`과 같을 때만 `true`다. 헤더가 없거나 `"null"`이면 `false`다.
  - `bffError(status: 401 | 403 | 404 | 405, code: ErrorCode, title: string, headers?: HeadersInit): Response`
    - 본문은 계약의 `ErrorDocument` 꼴이다: `{ errors: [{ status: String(status), code, title }], meta: { traceId } }`. traceId는 32자리 소문자 16진수 난수다.
    - `Content-Type: application/vnd.api+json`, `Cache-Control: no-store`
  - `proxyRoutes`
    - 값: `{ "/posts": ["GET","POST"], "/posts/{id}": ["GET","PATCH","DELETE"], "/users": ["GET"], "/users/{id}": ["GET"] } as const`
    - 타입: `satisfies { readonly [P in keyof ApiPaths]?: readonly ("GET"|"POST"|"PATCH"|"DELETE")[] }`
  - `matchProxyRoute(segments: readonly string[], method: string)`
    - 반환: `{ ok: true; path: string } | { ok: false; status: 404 } | { ok: false; status: 405; allow: string }`
    - 각 구간은 `/^[A-Za-z0-9][A-Za-z0-9._:~-]*$/`를 만족해야 한다. `..`, `/`, `%`, 빈 구간이 있으면 404다.
    - 경로는 `encodeURIComponent`로 다시 붙인다.
  - `handleApi(request: NextRequest, segments: readonly string[]): Promise<Response>`
    - 순서
      1. 경로 일치(404, 405와 `Allow`)
      2. 상태 변경 메서드면 같은 출처 검사(403 `permission.denied`)
      3. 세션(401 `auth.unauthenticated`)
      4. 백엔드로 전달
    - 전달 요청: `${API_BASE_URL}${path}${request.nextUrl.search}`. 헤더는 새로 만든다.
      - `Accept`, `Content-Type`(본문이 있을 때)
      - `Accept-Language`(`requestLocale`)
      - `traceparent`
      - `Authorization: Bearer <accessToken>`
      - `X-Forwarded-For`: `TRUSTED_CLIENT_IP_HEADER`가 정한 단일 주소일 때만 붙인다.
      - 브라우저의 `Cookie`·`Authorization`·전달 헤더는 옮기지 않는다.
    - 응답: 상태·본문·`Content-Type`·`Retry-After`·`Location`을 그대로 돌려주고 `Cache-Control: no-store`를 붙인다. 백엔드가 401이면 `expiredSessionCookie()`도 싣는다.
  - route: `type Context = { params: Promise<{ path: string[] }> }`. `GET`·`POST`·`PATCH`·`DELETE`가 모두 `async (request, { params }) => handleApi(request, (await params).path)`다.

- [ ] **Step 1: 실패하는 단위 테스트를 쓴다.** `src/bff/routes.test.ts`에 다음을 넣는다.
  - `계약 경로와 메서드만 통과시킨다`: `(["posts"],"GET")`→`/posts`, `(["posts","p1"],"PATCH")`→`/posts/p1`이다.
  - `허용 목록 밖 경로는 404, 메서드가 다르면 405다`(Review Focus 3)
    - `(["posts"],"DELETE")`는 405이고 `allow`가 `"GET, POST"`다.
    - `(["sessions"],"POST")`, `(["me"],"GET")`, `(["posts","p1","author"],"GET")`는 404다.
  - `인코딩한 점·슬래시와 빈 구간은 404다`(Review Focus 3): `[".."]`, `["posts",".."]`, `["posts","a/b"]`, `["posts","%2e%2e"]`, `["posts",""]`, `["posts","a\\b"]`가 모두 404다.
  - `허용 목록의 모든 경로·메서드가 계약에 있다`: 템플릿의 `contract/openapi.yaml`을 `yaml`로 읽는다. 모든 항목에 `paths["/api/v1"+route][method.toLowerCase()]`가 있어야 한다.

  `src/bff/origin.test.ts`에 `상태 변경은 같은 출처의 Origin만 받는다`를 넣는다. 같은 출처는 true, 포트가 다르면 false, `Origin`이 없으면 false, `"null"`이면 false다.
- [ ] **Step 2: 실패하는 proxy 테스트를 쓴다.** `scripts/admin-proxy.test.ts`는 가짜 `/api/v1/sessions` 서버를 띄운다. 응답은 테스트마다 200 또는 401이다.
  - `만료가 가까우면 갱신한 쿠키를 요청과 응답에 함께 싣는다`
    - `result.headers.get("x-middleware-request-cookie")`에 새 쿠키 값이 들어 있다.
    - `unsealSession(result.cookies.get(name).value)`의 `accessToken`이 새 토큰이다.
    - `location`은 null이다.
  - `갱신이 실패하면 요청과 응답에서 세션 쿠키를 지운다`(Review Focus 4)
    - 응답 쿠키 값이 `""`이고 `maxAge`가 0이다.
    - `x-middleware-request-cookie`에 세션 쿠키 이름이 없다.
  - `세션이 없으면 리디렉션 없이 통과한다`: 쿠키 없이 `/posts`를 요청하면 `location`이 null이고 `set-cookie`가 없다.
- [ ] **Step 3: 실패하는 통합 테스트를 쓴다.** `scripts/bff-api.integration.test.ts`는 목에 시드 관리자로 로그인해 봉인한 쿠키를 만들고 `handleApi`를 부른다. env는 stub한다: `API_BASE_URL=${mock}/api/v1`, `APP_URL=http://localhost:3001`.
  - `세션 토큰을 붙여 계약 목록을 그대로 돌려준다`: `GET /bff/api/posts?page[size]=1`이 200이다. `Content-Type`은 `application/vnd.api+json`, 본문 `data`는 배열, `Cache-Control`은 `no-store`, 응답에 `set-cookie`가 없다.
  - `Origin이 다르거나 없으면 상태 변경 요청을 403으로 막는다`(Review Focus 2)
    - `POST /bff/api/posts`를 `Origin: http://evil.test`로 보내면 403이다. `Origin` 없이 보내도 403이다. 오류 코드는 모두 `["permission.denied"]`다.
    - 그 뒤 목의 `GET /posts?filter[q]=<고유 제목>`이 0건이다(백엔드에 닿지 않았다).
    - `PATCH`와 `DELETE`도 같다.
  - `세션이 없으면 401 auth.unauthenticated다`
  - `백엔드 오류 문서와 상태를 그대로 전달한다`: 같은 출처로 없는 uuid에 PATCH하면 404이고 코드는 `["resource.not_found"]`다.
- [ ] **Step 4: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/bff scripts/admin-proxy.test.ts scripts/bff-api.integration.test.ts`가 FAIL이어야 한다.
- [ ] **Step 5: 구현한다.** Interfaces대로 구현한다. `src/proxy.ts`에서 next-intl 미들웨어를 뺀다. 공유 테스트 `scripts/refresh-address.integration.test.ts`도 그대로 통과해야 한다.
- [ ] **Step 6: 통과를 확인한다.** 위 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 7: 커밋한다.** 메시지는 `feat(nextjs-admin): 세션 갱신 proxy와 계약 허용 목록 BFF 프록시`다.

### Task 5: `/bff/session` 로그인·로그아웃·현재 사용자 (R9, R11, §7.3)

**Files:**
- Create: `src/providers/identity.ts`(타입만), `src/bff/session.ts`, `src/app/bff/session/route.ts`
- Test: `scripts/bff-session.integration.test.ts`(실제 목, `admin-fixture`의 `memberFixture`·`partialAdminFixture`·`seedFixture`)

**Interfaces:**
- Produces:
  - `src/providers/identity.ts`
    - `export type PermissionCode = components["schemas"]["PermissionCode"];`
    - `export interface AdminIdentity { id: string; email: string | null; name: string | null; locale: "ko" | "en"; permissions: PermissionCode[] }`
  - `src/bff/session.ts`
    - `currentSession(request: NextRequest): Promise<NextResponse>`
      - 세션이 없으면 401 `auth.unauthenticated`다.
      - `GET /me`가 401이면 401과 함께 쿠키를 지운다.
      - 권한에 `admin:access`가 없으면 `DELETE /sessions/current`를 부르고 쿠키를 지운 뒤 403 `permission.denied`다.
      - 통과하면 200 `AdminIdentity`다.
    - `createSession(request: NextRequest): Promise<NextResponse>`
      1. 같은 출처가 아니면 403이다.
      2. 본문을 zod `{ email: string().min(1), password: string().min(1) }`로 읽는다. 틀리면 400 `jsonapi.invalid_document`다.
      3. `POST /sessions`에 `grantType: "password"`로 보낸다.
      4. `GET /me`를 부른다. `admin:access`가 없으면 `DELETE /sessions/current`를 부르고 403 `permission.denied`다. 쿠키는 쓰지 않는다.
      5. 통과하면 `sessionCookie(sessionFromTokens(...))`를 응답에 싣고 200 `AdminIdentity`다.
      6. 백엔드 4xx(401 `auth.invalid_credentials`, 422, 429와 `Retry-After`)는 상태와 `ErrorDocument`를 그대로 준다.
    - `deleteSession(request: NextRequest): Promise<NextResponse>`
      - 같은 출처가 아니면 403이다.
      - 세션이 있으면 `DELETE /sessions/current`를 부른다. 실패해도 계속한다.
      - 쿠키를 지우고 204다.
    - API 호출은 `createApiClient({ baseUrl: getEnv().API_BASE_URL, locale: requestLocale(request), accessToken, clientIp })`로 한다. route 문맥 API(`next/headers`)는 쓰지 않는다. 그래야 테스트에서 `NextRequest`만으로 부를 수 있다.
  - route: `export const GET = currentSession; export const POST = createSession; export const DELETE = deleteSession;`

- [ ] **Step 1: 실패하는 통합 테스트를 쓴다.**
  - `관리자는 로그인하면 httpOnly 쿠키와 토큰 없는 사용자 정보를 받는다`(Review Focus 1)
    - 시드 관리자로 같은 출처 POST를 보내면 200이다.
    - 본문 키가 정확히 `["email","id","locale","name","permissions"]`이고 `permissions`에 `"admin:access"`가 있다.
    - `Set-Cookie`에 `admin-session=`, `HttpOnly`, `SameSite=lax`, `Path=/`가 있다.
    - 쿠키를 `unsealSession`으로 연 `accessToken`·`refreshToken` 문자열이 응답 본문 텍스트에 없다.
    - `NODE_ENV=production` stub에서는 이름이 `__Host-admin-session`이고 `Secure`가 있다.
  - `admin:access가 없으면 발급 세션을 폐기하고 쿠키를 쓰지 않는다`(Review Focus 5)
    - `memberFixture`의 계정으로 POST하면 403이고 코드는 `["permission.denied"]`다. 응답에 `set-cookie`가 없다.
    - member 자신의 클라이언트로 본 `GET /sessions`의 행 수가 로그인 시도 전과 같다.
  - `GET은 현재 사용자를, 쿠키가 없으면 401을 준다`
  - `DELETE는 백엔드 세션을 끝내고 쿠키를 지운다`: 그 뒤 같은 access token으로 목 `GET /me`를 부르면 401이다.
  - `Origin이 다르면 로그인·로그아웃을 403으로 막는다`(Review Focus 2): POST·DELETE를 `Origin: http://evil.test`로 보내면 403이다. POST는 목 세션을 만들지 않는다(시드 관리자의 `GET /sessions` 행 수로 확인한다).
  - `잘못된 비밀번호는 401 auth.invalid_credentials를 그대로 준다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run scripts/bff-session.integration.test.ts`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): 관리 권한을 확인하는 BFF 세션 route`다.

### Task 6: i18nProvider (§7.5, D3, D4)

**Files:**
- Create:
  - `src/providers/i18n/ra-ko.ts`: `raKorean: TranslationMessages`. `ra-language-english`와 같은 키를 한국어로 직접 쓴다.
  - `src/providers/i18n/polyglot.ts`, `src/providers/i18n/index.ts`
- Modify: `messages/ko.json`, `messages/en.json`
  - 앱 문구 키: `app.title`, `auth.noAdminAccess`
  - 덮어 쓰는 키: `ra.auth.username`("이메일"/"Email")
- Test: `src/providers/i18n/i18n.test.ts`

**Interfaces:**
- Produces:
  - `icuToPolyglot<T>(catalog: T): T`: 모든 문자열에서 `/\{(\w+)\}/g`를 `%{$1}`로 바꾼다.
  - `locales = [{ locale: "ko", name: "한국어" }, { locale: "en", name: "English" }] as const`
  - `createI18nProvider(): I18nProvider`
    - `polyglotI18nProvider(getMessages, "ko", locales)`로 만든다.
    - `getMessages(locale)`는 ra-core `mergeTranslations(locale === "en" ? englishMessages : raKorean, icuToPolyglot(shared[locale]), app[locale])`이다.
    - 공유 카탈로그는 `messages/shared/{ko,en}.json`, 앱 카탈로그는 `messages/{ko,en}.json`을 import한다.
  - 키 규칙
    - 리소스 이름: `resources.<name>.name`. 값은 polyglot 복수형 없이 한 형태다.
    - 필드 라벨: `resources.<name>.fields.<source>`
    - 선택지 이름: `resources.<name>.<field>.<value>`
    - 계약 에러 메시지: `errors.<code>`. 공유 카탈로그에서 온다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `한국어 ra 카탈로그는 ra-language-english와 키가 같다`: 둘을 펼친 키의 정렬 배열이 같다.
  - `한국어 ra 문구는 영어와 같은 %{변수}를 쓰고 복수형 구분이 없다`: 키마다 `%\{(\w+)\}`의 집합이 같고, 한국어 값에 `||||`가 없다.
  - `공유 ICU 문구를 polyglot 변수로 바꾸면 중괄호가 남지 않는다`: `icuToPolyglot(shared.ko)`와 `icuToPolyglot(shared.en)`의 모든 값을 `%\{\w+\}`에서 지운 뒤 `{`·`}`가 없다.
  - `기본 언어는 ko이고 ko·en만 고른다`: `getLocale()`은 `"ko"`이고, `getLocales()`는 `locales`와 같다.
  - `앱 문구가 ra 기본 문구를 덮고 공유 에러 문구를 변수와 함께 번역한다`
    - `translate("ra.auth.username")`은 `"이메일"`이다.
    - `translate("errors.validation.too_short", { min: 3 })`은 `"3자 이상 입력하세요."`다.
    - `changeLocale("en")` 뒤 `translate("ra.auth.username")`은 `"Email"`이다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers/i18n`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.** `raKorean`은 공유 로딩 문구 규칙에 맞춰 `ra.page.loading`을 "진행 중"으로, `ra.message.loading`을 "잠시 기다려 주세요"로 쓴다.
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check(`i18n` 단계가 앱 ko/en 키 대칭을 본다), 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): ra 한국어 카탈로그와 polyglot i18nProvider`다.

### Task 7: 리소스 선언과 JSON:API dataProvider (§7.4, D7–D9)

**Files:**
- Create:
  - `src/providers/resource.ts`
  - `src/providers/data/jsonapi.ts`, `src/providers/data/errors.ts`, `src/providers/data/index.ts`
- Test: `src/providers/data/jsonapi.test.ts`, `src/providers/data/data-provider.test.ts`(`vi.fn` fetch)

**Interfaces:**
- Produces:
  - `src/providers/resource.ts`

    ```ts
    export type AccessAction = "list" | "show" | "create" | "edit" | "delete" | "export";
    export interface ResourceDeclaration {
      readonly name: string; // ra-core 리소스 이름 = JSON:API type = /bff/api/<name>
      readonly sort: readonly string[]; // 계약 x-jsonapi-sort의 부분집합
      readonly filters: Readonly<Record<string, string>>; // ra 필터 키 → filter[<값>]
      readonly relationships?: Readonly<Record<string, { readonly type: string; readonly many?: true }>>;
      readonly writable: readonly string[]; // 생성·수정에 보내는 속성과 펼친 관계 키
      readonly access: Readonly<Partial<Record<AccessAction, readonly PermissionCode[]>>>;
    }
    export function defineResource<const T extends ResourceDeclaration>(declaration: T): T;
    export function relationKey(name: string, many: boolean): string; // author→authorId, roles→roleIds
    ```

  - `src/providers/data/jsonapi.ts`
    - `toRecord(resource: { id: string; attributes?: object; relationships?: Record<string, { data?: unknown }> }): RaRecord`
      - 결과는 `{ id, ...attributes, ...펼친 관계 }`다. 관계에 `data`가 없으면 건너뛴다. to-one의 `null`은 `null`로 둔다.
    - `toDocument(declaration, data: Partial<RaRecord>, previousData?: RaRecord, id?: Identifier): { data: { type; id?; attributes?; relationships? } }`
      - `writable`에 있는 키만 담는다. `previousData`가 있으면 값이 바뀐 키만 담는다(lodash `isEqual`).
      - 관계 키는 `relationships`의 `{ data: { type, id } | null }` 또는 배열로 보낸다.
    - `listQuery(declaration, params: { pagination?; sort?; filter? }): URLSearchParams`
      - `page[number]`, `page[size]`를 넣는다.
      - `sort`는 허용한 필드만 넣고, `DESC`면 앞에 `-`를 붙인다.
      - `filter[<계약 키>]`는 선언한 ra 키만 넣는다. 배열은 `,`로 잇는다. `undefined`·`null`·`""`는 뺀다.
  - `src/providers/data/errors.ts`: `toHttpError(status: number, body: unknown, translate: Translate): HttpError`
    - `message`는 첫 오류를 `translate(\`errors.${code}\`, meta.params ?? {})`로 번역한 값이다. JSON:API 오류가 아니면 `translate("ra.notification.http_error")`다.
    - `body.errors`
      - `source.pointer`가 `/data/attributes/<f>`인 오류는 `<f>`로 모은다.
      - `/data/relationships/<r>`인 오류는 `relationKey(r)`로 모은다.
      - 값은 번역한 문구다.
      - 필드 오류가 하나도 없으면 `body.errors`를 두지 않는다.
  - `src/providers/data/index.ts`: `createDataProvider(options: { declarations: readonly ResourceDeclaration[]; translate: Translate; locale: () => string; fetch?: typeof fetch }): DataProvider`
    - 요청: 주소는 `/bff/api/<name>[/<encodeURIComponent(id)>]?<query>`다. `credentials: "same-origin"`이다. 헤더는 `Accept`·`Content-Type`이 `application/vnd.api+json`이고 `Accept-Language`가 `locale()`이다.
    - `getList`: `listQuery`로 부른다. 반환은 `{ data: data.map(toRecord), total: meta.page.total }`다.
    - `getOne`: `GET /<name>/<id>`다.
    - `getMany`
      - 선언에 `id` 필터가 있으면 ID를 100개씩 나눈다. 조각마다 `filter[id]=<a,b,…>&page[size]=<조각 크기>`로 한 번씩 부른다.
      - 없으면 `getOne`을 병렬로 부른다.
    - `getManyReference`: `getList(resource, { ...params, filter: { ...params.filter, [params.target]: params.id } })`다.
    - `create`: `POST`다. `update`: `PATCH`이고 문서는 `toDocument(declaration, data, previousData, id)`다.
    - `delete`: `DELETE`다. 204면 `{ data: previousData ?? { id } }`를 돌려준다.
    - `updateMany`·`deleteMany`: `for…of`로 한 건씩 부르고 `{ data: ids }`를 돌려준다(D9).
    - 선언이 없는 리소스는 `Error("<resource>: 리소스 선언이 없다 — src/resources에 defineResource로 선언한다")`를 던진다.
    - `!response.ok`이면 `toHttpError`를 던진다.

- [ ] **Step 1: 실패하는 변환 테스트를 쓴다.** `jsonapi.test.ts`에 다음을 넣는다.
  - `관계를 <이름>Id·<단수>Ids로 펼친다`: `author`→`authorId`, `roles`→`roleIds`, `data` 없는 관계는 키가 없다.
  - `수정 문서는 바뀐 쓰기 필드만 담고 관계 키는 relationships로 보낸다`: `createdAt` 같은 쓰기 목록 밖 키는 빠진다.
  - `목록 쿼리는 허용한 정렬·필터만 보내고 내림차순은 -를 붙인다`
    - `{field:"title",order:"DESC"}`→`sort=-title`, `{field:"id"}`→`sort`가 없다.
    - 필터 `{q:"x", status:"draft", authorId:"u1", unknown:"y", empty:""}`는 `filter[q]`·`filter[status]`·`filter[author]`만 남는다.
- [ ] **Step 2: 실패하는 provider 테스트를 쓴다.** `data-provider.test.ts`에 다음을 넣는다.
  - `요청은 같은 출처 /bff/api로만 가고 현재 언어를 보낸다`: 주소가 `/bff/api/`로 시작하고, `credentials`가 `same-origin`이다. `locale()`이 `"en"`이면 `Accept-Language`가 `en`이다.
  - `getList는 meta.page.total을 total로 준다`
  - `getMany는 filter[id]와 ID 수만큼의 page[size]로 부르고 100개씩 나눈다`(M0 Review Focus 1): ID 150개면 2번 부르고 `page[size]`는 100과 50이다.
  - `getManyReference는 대상 필드를 계약 필터로 바꾼다`: `target: "authorId"`면 `filter[author]=<id>`다.
  - `updateMany·deleteMany는 한 건씩 차례로 부르고 첫 실패에서 멈춘다`
  - `검증 오류는 필드 오류로, 나머지는 번역한 메시지로 던진다`
    - 422(`pointer /data/attributes/title`, `validation.too_short`, `params {min:1}`)는 `HttpError.status` 422이고 `body.errors.title`이 번역 결과다.
    - 409 `resource.conflict`는 `message`가 번역 결과이고 `body.errors`가 `undefined`다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers/data`가 FAIL이어야 한다.
- [ ] **Step 4: 구현한다.**
- [ ] **Step 5: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(nextjs-admin): JSON:API dataProvider와 리소스 선언`이다.

### Task 8: authProvider와 권한 판정 (§7.3)

**Files:**
- Create: `src/providers/auth.ts`
- Test: `src/providers/auth.test.ts`(`vi.fn` fetch)

**Interfaces:**
- Consumes: `AdminIdentity`(Task 5), `ResourceDeclaration`(Task 7)
- Produces: `createAuthProvider(options: { declarations: readonly ResourceDeclaration[]; locale: () => string; fetch?: typeof fetch }): AuthProvider`
  - 상태: 모듈이 아니라 provider 인스턴스 안에 `identity: Promise<AdminIdentity> | null` 하나를 기억한다.
  - `login({ username, password })`
    - `POST /bff/session`에 JSON `{ email: username, password }`를 보낸다.
    - 200이면 identity를 기억한다.
    - 403이면 `Error("auth.noAdminAccess")`를 던진다.
    - 그 밖의 실패는 `Error(\`errors.${code}\`)`를 던진다.
  - `logout()`: `DELETE /bff/session`을 부르고 identity를 지운다.
  - `checkAuth()`: `GET /bff/session`이 200이면 identity를 바꾼다. 아니면 지우고 거절한다.
  - `checkError(error)`: `status === 401`이면 identity를 지우고 거절한다. 그 밖(403 포함)은 통과시킨다.
  - `getIdentity()`: 반환은 `{ id, fullName: name ?? email ?? id }`다.
  - `canAccess({ resource, action })`
    - identity의 권한에 `admin:access`가 없으면 `false`다.
    - 선언이 없는 리소스, 선언에 없는 동작은 `false`다.
    - 그 밖에는 `access[action]`의 모든 코드가 권한에 있어야 한다.
  - 모든 요청: `credentials: "same-origin"`, `Accept-Language: locale()`

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `로그인은 이메일로 /bff/session에 보내고 관리 권한이 없으면 auth.noAdminAccess로 실패한다`
  - `canAccess는 admin:access와 선언한 권한 코드를 모두 요구한다`
    - `posts.create`는 `["admin:access","posts:create"]`이면 true다. `["posts:create"]`만 있으면 false다.
    - 선언에 없는 `clone`은 false, 없는 리소스는 false다.
  - `checkAuth 뒤 canAccess·getIdentity는 다시 요청하지 않는다`: fetch는 1번만 불린다.
  - `checkError는 401이면 기억한 사용자를 지우고 거절하고 403은 통과시킨다`(Review Focus 4): 401 뒤의 `canAccess`는 `/bff/session`을 다시 부른다.
  - `getIdentity는 이름이 없으면 이메일을 fullName으로 쓴다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers/auth.test.ts`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): BFF 세션 authProvider와 권한 코드 판정`이다.

### Task 9: Astryx 껍데기 — Admin·레이아웃·로그인·알림 (§7.1, §7.6, D6)

**Files:**
- Create(화면층):
  - 진입점: `src/admin/index.ts`. `export * from "ra-core";` 뒤에 이 Task부터 만든 이름을 모두 낸다.
  - core: `src/admin/core/{Admin,RouterLink}.tsx`, `src/admin/core/useTheme.ts`
  - 레이아웃: `src/admin/layout/{Layout,AppBar,Sidebar,Menu,UserMenu,Logout,LocalesMenuButton,ToggleThemeButton,Title,TitlePortal,Notification,Loading,Confirm,NotFound,AccessDenied,AuthenticationError}.tsx`
  - 레이아웃 훅·상수: `src/admin/layout/useSidebarState.ts`, `src/admin/layout/keys.ts`(로딩 번역 키 상수)
  - 로그인: `src/admin/auth/{Login,LoginForm}.tsx`
- Create(Next):
  - `src/app/globals.css`: 세 줄이다. `@import "@astryxdesign/core/reset.css";`, `@import "@astryxdesign/core/astryx.css";`, 그리고 `src/astryx-themes.ts`가 theme CSS를 가져오지 않으면 `@import "@astryxdesign/theme-neutral/theme.css";`
  - `src/app/admin-entry.tsx`: `"use client"`. `next/dynamic(() => import("./admin-app"), { ssr: false })`를 렌더한다.
  - `src/app/admin-app.tsx`: `"use client"`. provider 세 개를 만들어 `<Admin>`에 넘긴다. 이 Task에서는 `Resource`가 없다.
- Modify:
  - `src/app/layout.tsx`: `import "./globals.css"`를 더한다.
  - `src/app/[[...rest]]/page.tsx`: `<AdminEntry />`를 렌더한다.
  - `vitest.config.ts`: `setupFiles: ["./scripts/test/dom.ts"]`를 더한다.
- Create(테스트 지원):
  - `scripts/test/dom.ts`: jsdom에 없을 때만 `window.matchMedia`·`ResizeObserver` stub을 정의한다.
  - `scripts/test/admin-render.tsx`
- Test(모두 `// @vitest-environment jsdom`): `src/admin/core/Admin.test.tsx`, `src/admin/layout/Layout.test.tsx`, `src/admin/layout/Notification.test.tsx`, `src/admin/auth/LoginForm.test.tsx`

**Interfaces:**
- Produces(react-admin 5.15.7과 같은 이름·props·기본값. 오른쪽은 Astryx 조합):

| 이름 | 핵심 props(기본값) | Astryx 조합 |
| --- | --- | --- |
| `Admin` | `CoreAdminProps`. 기본값: `layout=Layout`, `loginPage=Login`, `loading=Loading`, `catchAll=NotFound`, `accessDenied=AccessDenied`, `authenticationError=AuthenticationError`, `store=localStorageStore()`. 더하는 것: `theme?: DefinedTheme`(기본 neutral), `defaultTheme?: "light" \| "dark"`, `notification=Notification` | 바깥에서 안쪽 순서: `CoreAdminContext` → `Theme mode={useTheme()}` → `InternationalizationProvider locale` → `LinkProvider component={RouterLink}` → `CoreAdminUI` + `notification` |
| `AdminContext`, `AdminUI` | `Admin`을 둘로 나눈 것(react-admin과 같다) | 위와 같다 |
| `RouterLink` | 내부 전용. `{ href, ...rest }` | ra-core `LinkBase to={href}` |
| `useTheme` | 반환은 `[mode, setMode]`. 값은 store 키 `theme`이고, 없으면 `defaultTheme`, 그것도 없으면 `"system"`이다 | — |
| `useSidebarState` | 반환은 `[open, setOpen]`. store 키는 `sidebar.open`, 기본 `true`다 | — |
| `Layout` | `children`, `appBar=AppBar`, `menu=Menu`, `sidebar=Sidebar`, `className` | `AppShell topNav sideNav contentPadding` |
| `AppBar` | `toolbar`(기본은 `LocalesMenuButton`·`ToggleThemeButton`), `userMenu=<UserMenu/>`(`false`면 숨김), `title`, `className` | `TopNav heading={<TitlePortal/>} endContent` |
| `TitlePortal` | `className` | `Heading`에 `id="react-admin-title"`을 단다 |
| `Title` | `title`, `defaultTitle`. 문자열은 번역한다 | `createPortal(<Text>, #react-admin-title)` |
| `Sidebar` | `children`. 열림 상태는 `useSidebarState` | `SideNav collapsible={{ isCollapsed, onCollapsedChange }}` |
| `Menu` | `children`(기본 `Menu.ResourceItems`), `dense`. 정적 멤버 `Menu.Item`(`to`, `primaryText`, `leftIcon`), `Menu.ResourceItem`(`name`), `Menu.ResourceItems` | `SideNavSection`과 `SideNavItem label href isSelected`. 리소스 항목은 `useCanAccess({ action: "list" })`이 거짓이면 숨긴다 |
| `UserMenu` | `children`(기본 `<Logout/>`), `label="ra.auth.user_menu"`, `icon` | `DropdownMenu`, 트리거는 `Avatar`(`useGetIdentity().identity.fullName`) |
| `Logout` | `redirectTo`, `className` | `DropdownMenuItem label=translate("ra.auth.logout")`, `useLogout()` |
| `LocalesMenuButton` | `languages`(기본 `useLocales()`), `icon` | `DropdownMenu` + `DropdownMenuRadioGroup`, `useLocaleState()` |
| `ToggleThemeButton` | `className` | `IconButton label=translate("ra.action.toggle_theme")` |
| `Notification` | `type="info"`, `autoHideDuration=4000`, `multiLine=false`, `className` | `useToast()`. 실행 취소 버튼은 `endContent`의 `Button label=translate("ra.action.undo")`다. Astryx의 `onHide`가 react-admin의 `handleExited` 역할을 한다 |
| `Loading` | `loadingPrimary="ra.page.loading"`, `loadingSecondary="ra.message.loading"`(값은 `keys.ts` 상수) | `Center`, `Spinner label`, `Text` |
| `Confirm` | `isOpen`, `loading`, `title`, `content`, `confirm="ra.action.confirm"`, `cancel="ra.action.cancel"`, `onClose`, `onConfirm`, `titleTranslateOptions`, `contentTranslateOptions` | `AlertDialog isOpen onOpenChange title description actionLabel onAction cancelLabel isActionLoading`. `content`는 문자열만 받는다(MUI와 다른 점) |
| `NotFound`, `AccessDenied`, `AuthenticationError` | `className` | `EmptyState`. 문구는 `ra.page.not_found`, `ra.page.access_denied`, `ra.page.authentication_error`다 |
| `Login` | `children=<LoginForm/>`, `backgroundImage`(받지만 쓰지 않는다. MUI와 다른 점), `className`. 이미 로그인했으면 `useCheckAuth`로 `/`에 보낸다 | `Center` + `Card` + `Heading` |
| `LoginForm` | `redirectTo`, `className`, `children` | ra-core `Form`. 이메일 칸 `TextInput source="username" label="ra.auth.username"`, 비밀번호 칸 `type="password"`, 제출 `Button type="submit" label="ra.auth.sign_in"`. `useLogin()`이 실패하면 `useNotify()`로 `error.message`를 띄운다 |

- `Notification`의 동작(ra-ui-materialui 5.15.7과 같다)
  - 메시지가 문자열이면 `translate(message, messageArgs)`로 보인다.
  - 사라질 때(`onHide`)
    - 되돌릴 수 있는 알림이면 `useTakeUndoableMutation()`의 변경을 `{ isUndo: false }`로 실행한다.
    - 변경이 없으면 `undoableEventEmitter.emit("end", { isUndo: false })`다.
  - 실행 취소: 같은 변경을 `{ isUndo: true }`로 실행한다. 이미 꺼낸 변경은 다시 실행하지 않는다(`isMutationTaken` ref).
  - 되돌릴 수 있는 알림이 떠 있는 동안 `beforeunload`에서 `preventDefault()`와 `returnValue = ""`를 둔다.
- `renderAdmin(ui: ReactElement, options?: { dataProvider?; authProvider?; i18nProvider?; initialEntries?: string[] })`
  - `TestMemoryRouter`와 `AdminContext store={memoryStore()}`로 감싼다.
  - 기본 dataProvider는 `testDataProvider()`, 기본 i18nProvider는 `createI18nProvider()`다.

- [ ] **Step 1: Astryx props를 확인한다.** `pnpm exec astryx component AppShell TopNav SideNav SideNavItem SideNavSection DropdownMenu DropdownMenuRadioGroup Avatar IconButton Toast AlertDialog EmptyState Spinner Center Card Heading Text LinkProvider Theme InternationalizationProvider`의 props를 읽는다.
  - 표와 다른 이름이 있으면 Astryx 쪽을 따르고 docs 표(Task 14)에 적는다.
  - `ls node_modules/@astryxdesign/core/locales/ | grep -i '^ko'`로 D14의 한국어 모듈이 있는지 본다.
- [ ] **Step 2: 실패하는 테스트를 쓴다.**
  - `Admin.test.tsx`: `인증되지 않으면 Login을 보여 주고 로그인하면 첫 리소스 목록으로 간다`. 가짜 authProvider를 쓰고, 리소스 `posts`의 `list`는 테스트 컴포넌트다.
  - `Layout.test.tsx`
    - `메뉴는 canAccess가 허용한 리소스만 보여 주고 사용자 메뉴에서 로그아웃한다`: 두 리소스 중 하나만 허용한다. 로그아웃하면 `logout`이 1번 불린다.
    - `LocalesMenuButton으로 English를 고르면 화면 문구가 영어로 바뀐다`: `ra.auth.logout`이 "로그아웃"에서 "Logout"으로 바뀐다.
    - `ToggleThemeButton은 theme 저장소 값을 light와 dark로 바꾼다`
    - `Title은 앱 바의 TitlePortal에 번역한 제목을 그린다`
  - `Notification.test.tsx`
    - `되돌릴 수 있는 알림에서 실행 취소를 누르면 변경을 isUndo:true로 한 번만 끝낸다`: `useAddUndoableMutation`으로 넣은 `vi.fn`이 `{isUndo:true}`로 정확히 1번 불린다.
    - `알림이 사라지면 변경을 isUndo:false로 실행한다`: 가짜 타이머로 4000ms를 보낸 뒤 확인한다.
    - `되돌릴 수 있는 알림이 떠 있으면 페이지를 떠날 때 묻는다`: `beforeunload` 이벤트의 `defaultPrevented`가 true다.
  - `LoginForm.test.tsx`: `이메일 라벨로 username을 받아 login에 넘기고 실패 메시지를 알림으로 보여 준다`. `auth.noAdminAccess`를 던지면 그 한국어 문구가 화면에 보인다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin`가 FAIL이어야 한다.
- [ ] **Step 4: 구현한다.** 화면 파일은 Task 3 린트를 통과해야 한다. 간격은 컴포넌트 props(`contentPadding`, `gap`)로만 준다.
- [ ] **Step 5: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다. `pnpm --dir templates/nextjs-admin build`도 성공해야 한다(클라이언트 번들에 `server-only` 모듈이 섞이면 여기서 실패한다).
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(nextjs-admin): Astryx Admin 껍데기·레이아웃·로그인·알림`이다.

### Task 10: 필드와 입력 부품

**Files:**
- Create:
  - 필드: `src/admin/field/{TextField,DateField,SelectField,ReferenceField}.tsx`
  - 상세: `src/admin/detail/Labeled.tsx`
  - 입력: `src/admin/input/{TextInput,SelectInput,SearchInput}.tsx`, `src/admin/input/useInputStatus.ts`
- Modify: `src/admin/index.ts`(이 Task의 이름을 낸다)
- Test(모두 jsdom): `src/admin/field/fields.test.tsx`, `src/admin/input/inputs.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 핵심 props(기본값) | 구현 |
| --- | --- | --- |
| `TextField` | 공통 필드 props(`source`, `label`, `sortable`, `sortBy`, `sortByOrder`, `emptyText`, `textAlign`, `className`, `record`, `resource`) | `useFieldValue({ source })`로 값을 읽어 Astryx `Text`로 보인다. 빈 값은 `translate(emptyText)`다 |
| `DateField` | 공통 props와 `locales`, `options`, `showTime=false`, `showDate=true`, `transform` | react-admin과 같은 서식 규칙이다(`toLocaleDateString`, `toLocaleTimeString`, `toLocaleString`). `locales`가 없으면 현재 ra 로케일이다 |
| `SelectField` | 공통 props와 `choices`(필수), `optionText="name"`, `optionValue="id"`, `translateChoice=true` | `useChoices` |
| `ReferenceField` | `source`, `reference`(필수), `link`(기본 `"edit"`, `false`면 링크 없음), `children`(기본은 `recordRepresentation`), `emptyText`, `queryOptions` | ra-core `ReferenceFieldBase`. 링크는 Astryx `Link`다 |
| `Labeled` | `label`, `children`, `isRequired`, `className` | `Field`/`FieldLabel`. 라벨은 ra-core `useTranslateLabel`로 만든다 |
| `TextInput` | 공통 입력 props(`source`, `label`, `helperText`, `defaultValue`, `validate`, `parse`, `format`, `readOnly`, `disabled`, `className`)와 `multiline=false`, `type="text"`, `resettable`, `minRows`/`rows` | `useInput`. `multiline`이면 `TextArea rows={rows ?? minRows ?? 3}`, 아니면 `TextInput`이다. 필수 여부는 `isRequired(validate)`로 정한다 |
| `SelectInput` | 공통 입력 props와 `choices`, `optionText`, `optionValue`, `translateChoice=true`, `emptyText=""`, `emptyValue=""`, `isPending` | `useChoicesContext`/`useChoices`와 `useInput`. Astryx `Selector`의 `options`에는 `{ value: String(id), label }`을 넘긴다. 필수가 아니면 `hasClear`를 켜고, 지우면 `emptyValue`로 바꾼다 |
| `SearchInput` | `source="q"`, `placeholder`(기본 `ra.action.search`), `alwaysOn`. 라벨은 숨긴다 | `TextInput type="search" startIcon="search" isLabelHidden` |

- `useInputStatus(fieldState): { type: "error"; message: string } | undefined`
  - react-admin `ValidationError`와 같이 번역한다. 문자열이면 `translate(message, { _: message })`, 객체면 `translate(message.message, message.args)`다.
  - `isTouched || isSubmitted`일 때만 돌려준다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `fields.test.tsx`
    - `TextField는 값을, 비면 emptyText를 보인다`
    - `DateField는 showTime에 따라 날짜·시간을 현재 로케일로 서식한다`: `ko-KR`과 `en-US`의 결과가 `toLocaleString`과 같다.
    - `SelectField는 선택지 이름을 번역해 보인다`: `resources.posts.status.draft`가 번역된다.
    - `ReferenceField는 참조 레코드를 getMany로 읽어 recordRepresentation으로 보이고 link={false}면 링크가 없다`
    - `Labeled는 리소스 필드 라벨을 번역한다`
  - `inputs.test.tsx`
    - `TextInput은 multiline이면 여러 줄 입력이고 서버 필드 오류를 status로 보인다`: 제출 결과가 `HttpError(…, { errors: { title: "…" } })`이면 그 문구가 보인다.
    - `SelectInput은 선택지를 번역하고 필수가 아니면 지울 수 있다`
    - `SearchInput은 라벨 없이 ra.action.search 자리표시자를 쓴다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/field src/admin/input`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): Astryx 필드·입력 부품`이다.

### Task 11: 목록 부품

**Files:**
- Create:
  - 목록: `src/admin/list/{List,ListView,ListToolbar,Pagination,DataTable,Empty}.tsx`
  - 필터: `src/admin/list/filter/{FilterForm,FilterButton}.tsx`
  - 툴바: `src/admin/layout/TopToolbar.tsx`
  - 버튼: `src/admin/button/{CreateButton,ExportButton,EditButton,ShowButton,BulkDeleteButton}.tsx`
- Modify: `src/admin/index.ts`
- Test(모두 jsdom): `src/admin/list/List.test.tsx`, `src/admin/list/DataTable.test.tsx`, `src/admin/button/list-buttons.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 핵심 props(기본값) | 구현 |
| --- | --- | --- |
| `List` | `actions`(기본 내부 `ListActions`), `children`, `empty`(기본 `<Empty/>`), `exporter`, `filter`, `filterDefaultValues`, `filters`, `pagination`(기본 `<Pagination/>`), `perPage=10`, `sort`, `storeKey`, `title`, `disableSyncWithLocation`, `debounce=500`, `queryOptions`, `resource`, `emptyWhileLoading`, `className` | `ListBase` + `ListView` |
| `ListView` | 내부 전용 | `VStack`: `Title`, `ListToolbar`, 본문, 페이지. 총수가 0이고 필터가 없으면 `empty`다 |
| `ListToolbar` | 내부 전용. `filters`, `actions` | `HStack`: 왼쪽 `FilterForm`, 오른쪽 `actions` |
| 내부 `ListActions` | — | 필터가 있으면 `FilterButton`, 생성 권한이 있으면 `CreateButton`, `exporter !== false`면 `ExportButton` |
| `TopToolbar` | `children`, `className` | `HStack` 끝 정렬 |
| `FilterForm` | `filters`(기본 `useListContext`의 필터) | ra-core `FilterLiveForm`. `alwaysOn`과 `displayedFilters`에 있는 입력만 보인다. `alwaysOn`이 아니면 옆에 숨기기 `IconButton`이 붙는다 |
| `FilterButton` | `filters`, `label="ra.action.add_filter"` | `DropdownMenu`. 숨은 필터를 고르면 `showFilter(source, defaultValue)`다 |
| `DataTable` | `children`, `bulkActionButtons`(기본 `<BulkDeleteButton/>`, `false`면 선택 없음), `empty`(기본 `<Empty/>`), `hiddenColumns=[]`, `hover=true`, `isRowSelectable`, `rowClick`, `size="small"`, `storeKey`, `className` | ra-core `DataTableBase`. `loading`은 `Skeleton` 행이다. 표는 Astryx `Table`을 children 모드로 쓴다(`TableHeader`, `TableHeaderCell`, `TableBody`, `TableRow`, `TableCell`). `size`는 `small`→`density="compact"`, `medium`→`"balanced"`다 |
| `DataTable.Col` | `source`, `label`, `field`, `render`, `children`, `disableSort=false`, `sortByOrder="ASC"`, `align="left"`, `className`, `headerClassName`, `cellClassName` | ra-core DataTable 렌더 문맥(`DataTableRenderContext`)이 `"header"`면 머리 칸, `"data"`면 값 칸을 그린다. 값 칸 우선순위는 `children` → `render(record)` → `field` → `TextField source`다. 머리 칸은 정렬 버튼과 `aria-sort`를 단다 |
| `Pagination` | `rowsPerPageOptions=[5,10,25,50]`, `limit` | `useListPaginationContext`. Astryx `Pagination page totalItems pageSize pageSizeOptions onChange onPageSizeChange`. 총수가 0이면 `limit`(기본 null)을 보인다 |
| `Empty` | `className` | `EmptyState`. 제목은 `ra.page.empty`(`{ name }`), 설명은 `ra.page.invite`, 생성 권한이 있으면 `CreateButton`이 붙는다 |
| `CreateButton` | `label="ra.action.create"`, `resource`, `to`, `icon`, `className` | `useCreatePath`, `useCanAccess({ action: "create" })`. Astryx `Button href variant="primary"` |
| `ExportButton` | `label="ra.action.export"`, `exporter`, `maxResults=1000`, `meta`, `icon` | react-admin과 같다. `dataProvider.getList(resource, { sort, filter: { ...filterValues, ...filter }, pagination: { page: 1, perPage: maxResults }, meta })`의 결과를 `exporter(data, fetchRelatedRecords(dataProvider), dataProvider, resource)`에 넘긴다. 내보내기 권한이 없으면 숨긴다 |
| `EditButton` | `label="ra.action.edit"`, `record`, `resource`, `icon`, `scrollToTop=true` | `useCreatePath({ type: "edit" })`, `useCanAccess({ action: "edit" })`. 클릭 이벤트가 행 클릭으로 번지지 않게 막는다 |
| `ShowButton` | `label="ra.action.show"`. 나머지는 위와 같다 | `type: "show"`, `action: "show"` |
| `BulkDeleteButton` | `label="ra.action.delete"`, `mutationMode="undoable"`, `mutationOptions`, `confirmTitle`, `confirmContent`, `successMessage` | ra-core `useBulkDeleteController`. `undoable`이 아니면 먼저 `Confirm`을 띄운다. 삭제 권한이 없으면 숨긴다 |

- 선택 툴바: `DataTable`은 선택이 하나 이상이면 표 위에 Astryx `TableSelectionToolbar`(props는 `astryx component TableSelectionToolbar`로 확인)를 띄우고, 그 안에 `bulkActionButtons`를 둔다. 선택은 `DataTableSelectedIdsContext`와 `DataTableCallbacksContext`(`handleToggleItem`, `onSelect`)로 한다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `List.test.tsx`
    - `List는 perPage 10과 sort로 getList를 부르고 결과와 총수를 보인다`
    - `SearchInput 필터를 입력하면 debounce 뒤 filter.q로 다시 부른다`
    - `FilterButton으로 숨은 필터를 보이게 하고 다시 숨긴다`
    - `Pagination에서 다음 쪽을 누르면 page 2로 부른다`
    - `결과도 필터도 없으면 Empty와 CreateButton을 보인다`
  - `DataTable.test.tsx`
    - `DataTable.Col은 머리 칸과 값 칸을 그리고 정렬 머리를 누르면 ASC→DESC로 setSort한다`
    - `disableSort 열은 정렬 버튼이 없다`
    - `rowClick 기본값은 편집 화면으로 간다`
    - `행을 고르면 선택 툴바와 BulkDeleteButton이 보인다`
  - `list-buttons.test.tsx`
    - `CreateButton·EditButton·ShowButton·BulkDeleteButton은 canAccess가 거짓이면 그리지 않는다`
    - `ExportButton은 현재 필터·정렬로 maxResults만큼 읽어 exporter에 넘긴다`
    - `BulkDeleteButton은 undoable이면 알림을 띄우고 실행 취소하면 deleteMany를 부르지 않는다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/list src/admin/button`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): Astryx 목록·DataTable·필터·페이지 부품`이다.

### Task 12: 상세·편집·생성·삭제 부품

**Files:**
- Create:
  - 상세: `src/admin/detail/{Show,ShowView,SimpleShowLayout,Edit,EditView,Create,CreateView}.tsx`
  - 폼: `src/admin/form/{SimpleForm,Toolbar}.tsx`
  - 버튼: `src/admin/button/{SaveButton,DeleteButton,ListButton}.tsx`
- Modify: `src/admin/index.ts`
- Test(모두 jsdom): `src/admin/detail/detail.test.tsx`, `src/admin/button/DeleteButton.test.tsx`

**Interfaces:**
- Produces:

| 이름 | 핵심 props(기본값) | 구현 |
| --- | --- | --- |
| `Show` | `actions`(기본: 편집 뷰가 있고 권한이 있으면 `<TopToolbar><EditButton/></TopToolbar>`), `children`, `emptyWhileLoading`, `id`, `queryOptions`, `resource`, `title`, `className` | `ShowBase` + `ShowView`(`Title`, actions, `Card`) |
| `SimpleShowLayout` | `children`, `className`, `spacing` | `VStack`. 자식마다 `Labeled`로 감싼다. 자식의 `label={false}`면 감싸지 않는다 |
| `Edit` | `actions`(기본: 상세 뷰가 있으면 `ShowButton`), `children`, `mutationMode="undoable"`, `mutationOptions`, `redirect="list"`, `transform`, `id`, `queryOptions`, `resource`, `title` | `EditBase` + `EditView` |
| `Create` | `actions`, `children`, `mutationOptions`, `record`, `redirect="edit"`, `transform`, `resource`, `title` | `CreateBase` + `CreateView` |
| `SimpleForm` | `children`, `defaultValues`, `toolbar`(기본 `<Toolbar/>`, `false`면 없음), `validate`, `warnWhenUnsavedChanges`, `sanitizeEmptyValues`, `className` | ra-core `Form` + `FormLayout`/`VStack` + toolbar |
| `Toolbar` | `children`(기본: `SaveButton`, 그리고 편집 문맥이고 삭제 권한이 있으면 `DeleteButton`), `className` | `HStack`(양 끝 정렬) |
| `SaveButton` | `label="ra.action.save"`, `alwaysEnable=false`, `type="submit"`, `mutationOptions`, `transform`, `icon` | `useSaveContext`, react-hook-form `useFormState`. `alwaysEnable`이 아니면 바뀐 값이 없을 때와 제출 중일 때 끈다. 제출 중에는 `isLoading`이다 |
| `DeleteButton` | `label="ra.action.delete"`, `mutationMode`(기본: SaveContext의 값, 없으면 `"undoable"`), `mutationOptions`, `redirect="list"`, `record`, `resource`, `confirmTitle`, `confirmContent`, `successMessage` | ra-core `useDeleteController`. `undoable`이면 바로 `handleDelete`, 아니면 `Confirm` 뒤에 부른다. 삭제 권한이 없으면 그리지 않는다. Astryx `Button variant="destructive"` |
| `ListButton` | `label="ra.action.list"`, `resource`, `icon` | `useCreatePath({ type: "list" })`, 목록 권한을 확인한다 |

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `detail.test.tsx`
    - `Show는 getOne 결과를 SimpleShowLayout의 라벨과 함께 보이고 EditButton을 둔다`
    - `Edit는 바뀐 값만 update에 넘기고 기본 undoable이라 알림이 끝난 뒤 저장한다`
    - `Edit에서 서버 검증 오류가 오면 그 필드 아래에 문구를 보인다`
    - `Create는 저장 뒤 편집 화면으로 간다`
    - `SaveButton은 바뀐 값이 없으면 꺼져 있다`
  - `DeleteButton.test.tsx`
    - `DeleteButton은 undoable이면 바로 목록으로 가고 실행 취소하면 delete를 부르지 않는다`
    - `pessimistic이면 Confirm에서 확인해야 delete를 부른다`
    - `삭제 권한이 없으면 그리지 않는다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/admin/detail src/admin/button/DeleteButton.test.tsx`가 FAIL이어야 한다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 통과를 확인한다.** 테스트, 템플릿 check, 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** 메시지는 `feat(nextjs-admin): Astryx 상세·편집·생성·삭제 부품`이다.

### Task 13: posts 골든·users 참조 등록과 목 E2E

**Files:**
- Create:
  - posts 골든(`template.json`의 `goldenModule`): `src/resources/posts/{resource.ts,PostList.tsx,PostShow.tsx,PostEdit.tsx,PostCreate.tsx,choices.ts,index.tsx}`
  - users 참조: `src/resources/users/{resource.ts,index.tsx}`
  - 등록 목록: `src/resources/index.ts`
- Modify:
  - `src/app/admin-app.tsx`: `declarations`를 provider에 넘기고 `<Resource {...posts} /><Resource {...users} />`를 렌더한다.
  - `messages/{ko,en}.json`: 아래 키를 더한다.
    - `resources.posts.name`
    - `resources.posts.fields.{title,body,status,authorId,createdAt,publishedAt}`
    - `resources.posts.status.{draft,published}`
    - `resources.users.name`
    - `resources.users.fields.{createdAt,name,email,status}`
  - `e2e/fixtures.ts`: `login(page, account)`을 다시 쓴다.
- Test:
  - `src/resources/resources.test.ts`
  - E2E: `e2e/auth.spec.ts`, `e2e/posts.spec.ts`

**Interfaces:**
- Produces:
  - `postsDeclaration = defineResource({ … })`
    - `name`: `"posts"`
    - `sort`: `["createdAt","publishedAt","title"]`
    - `filters`: `{ q: "q", status: "status", authorId: "author", id: "id" }`
    - `relationships`: `{ author: { type: "users" }, coverImage: { type: "files" } }`
    - `writable`: `["title","body","status"]`
    - `access`: `{ list: [], show: [], export: [], create: ["posts:create"], edit: ["posts:manage"], delete: ["posts:manage"] }`
  - `usersDeclaration = defineResource({ … })`
    - `name`: `"users"`
    - `sort`: `["createdAt","name","email"]`
    - `filters`: `{ q: "q", status: "status", id: "id" }`
    - `relationships`: `{ roles: { type: "roles", many: true } }`
    - `writable`: `[]`
    - `access`: `{ list: ["users:read"], show: ["users:read"] }`
  - `posts: ResourceProps`는 `{ name: "posts", list: PostList, show: PostShow, edit: PostEdit, create: PostCreate, recordRepresentation: "title" }`다. `users: ResourceProps`는 `{ name: "users", recordRepresentation: (r) => r.name ?? r.email ?? r.id }`다.
  - `src/resources/index.ts`: `export const declarations = [postsDeclaration, usersDeclaration]`, `export { posts, users }`
  - `statusChoices = [{ id: "draft", name: "resources.posts.status.draft" }, { id: "published", name: "resources.posts.status.published" }]`
  - 화면(모두 `@/admin`에서만 import한다)
    - `PostList`
      - `<List filters={[<SearchInput source="q" alwaysOn />, <SelectInput source="status" choices={statusChoices} />]} sort={{ field: "createdAt", order: "DESC" }}>`
      - 그 안의 `DataTable` 열: `title`, `status`(`SelectField`, `disableSort`), `authorId`(`ReferenceField reference="users" link={false}`, `disableSort`), `createdAt`(`DateField`), `publishedAt`(`DateField`), 그리고 `ShowButton` 열
    - `PostShow`: `SimpleShowLayout`이 `TextField title`, `SelectField status`, `ReferenceField authorId`, `TextField body`, `DateField createdAt showTime`, `DateField publishedAt showTime`을 담는다.
    - `PostEdit`·`PostCreate`: `SimpleForm`이 `TextInput source="title" validate={required()}`, `TextInput source="body" multiline rows={12}`(R16), `SelectInput source="status" choices={statusChoices} validate={required()}`을 담는다. `PostCreate`의 `defaultValues`는 `{ status: "draft", body: "" }`다.
  - `login(page, account: { email; password })`: `/login`으로 가서 라벨 "이메일"·"비밀번호"를 채우고 "로그인" 버튼을 누른다. 문구는 `src/providers/i18n`의 한국어 카탈로그에서 읽는다.

- [ ] **Step 1: 실패하는 선언 테스트를 쓴다.** `src/resources/resources.test.ts`에 다음을 넣는다.
  - `리소스 선언의 정렬·필터·쓰기 키는 계약에 있다`: 템플릿 `contract/openapi.yaml`의 `GET /api/v1/<name>`에서 확인한다.
    - `sort`가 `x-jsonapi-sort`의 부분집합이다.
    - 모든 `filter[<값>]`이 parameters에 있다.
    - `writable`의 속성 키는 POST·PATCH requestBody 스키마의 `data.attributes`(관계 키는 `data.relationships`) 속성이다.
  - `리소스 이름과 선언한 필드의 라벨이 ko·en에 모두 있다`
    - 선언마다 `resources.<name>.name`이 있다.
    - `[...writable, ...sort, ...Object.keys(filters)]`에서 `q`·`id`를 뺀 각 키에 `resources.<name>.fields.<key>`가 있다. posts는 `title, body, status, createdAt, publishedAt, authorId`, users는 `createdAt, name, email, status`다.
- [ ] **Step 2: 실패하는 E2E를 쓴다.** 계정은 `e2e/fixtures.ts`의 `admin(request)`(권한 `["admin:access","posts:create","posts:manage","users:read"]`)와 `member(request)`를 쓴다. 글은 테스트마다 고유 접두사로 API에서 만든다.
  - `e2e/auth.spec.ts`
    - `관리자는 로그인하면 글 목록으로 가고 로그아웃하면 로그인 화면으로 돌아간다`
    - `관리 권한이 없는 계정은 로그인하지 못하고 세션 쿠키가 남지 않는다`(Review Focus 5)
      - "관리 화면에 접근할 권한이 없습니다." 문구가 보인다.
      - `context.cookies()`에 `__Host-admin-session`이 없다.
      - `request.get("/bff/session")`이 401이다.
    - `세션 쿠키는 httpOnly라 페이지 스크립트가 읽지 못한다`(Review Focus 1)
      - 로그인 뒤 `page.evaluate(() => document.cookie)`에 쿠키 이름이 없다.
      - `context.cookies()`의 그 쿠키가 `httpOnly: true`, `sameSite: "Lax"`다.
    - `다른 출처의 상태 변경 요청은 403이다`(Review Focus 2): 로그인한 context의 `request.post("/bff/api/posts", { headers: { Origin: "http://evil.test" }, data: … })`가 403이다.
    - `English를 고르면 메뉴와 목록 문구가 영어로 바뀐다`
  - `e2e/posts.spec.ts`
    - `목록은 검색·상태 필터·제목 정렬·페이지 이동을 한다`
      - 접두사 글 11개를 만들고 1개를 발행한다.
      - 검색으로 10행과 2쪽 1행을 확인한다.
      - 제목 머리를 누르면 첫 행이 `-00`, 다시 누르면 `-10`이다.
      - 상태 필터를 "발행됨"으로 두면 1행이다.
      - 요청 URL에 `filter%5Bq%5D`와 `sort=title`이 있다(`page.waitForRequest`).
    - `글을 만들면 편집 화면으로 가고 목록에 보인다`
    - `글을 고치면 목록에 바뀐 제목이 보인다`
    - `상세 화면은 작성자 이름과 상태 이름을 보여 준다`
    - `삭제는 실행 취소하면 남고, 알림이 끝나면 API에서 사라진다`
      - 실행 취소한 뒤 API `GET /posts/{id}`는 200이다.
      - 다시 삭제하고 알림이 사라지면 404다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/resources`와 `pnpm --dir templates/nextjs-admin test:e2e`가 FAIL이어야 한다.
- [ ] **Step 4: 구현한다.** Interfaces대로 리소스를 선언하고 등록한다.
- [ ] **Step 5: 통과를 확인한다.**
  - 템플릿 check가 성공 한 줄이어야 한다.
  - `pnpm --dir templates/nextjs-admin test:e2e`가 10개 모두 passed여야 한다. 목은 4111, 운영 admin은 3101이다.
  - 루트 `pnpm check`가 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(nextjs-admin): posts 골든 리소스와 목 E2E`다.

### Task 14: 저장소 연결·문서·최종 검사

**Files:**
- Modify(저장소):
  - 루트 `AGENTS.md`
    - 맨 앞 소개 문장에 "Next.js admin"을 더한다.
    - 구조 표에 `templates/nextjs-admin/` 행을 더한다: "Next.js admin. ra-core + Astryx 화면층, BFF 프록시·세션, 자체 계약·목".
    - 명령 표에 네 행을 더한다.
      - `pnpm --dir templates/nextjs-admin setup`: admin의 고정 의존성·Chromium 설치와 환경 준비
      - `pnpm --dir templates/nextjs-admin dev`: 단독 admin(3001)·목(4011), 백엔드 모드의 admin
      - `pnpm --dir templates/nextjs-admin check`: admin 자체 검사. 루트 check의 템플릿 구조·사본 검사와 함께 통과해야 한다
      - `pnpm --dir templates/nextjs-admin test:e2e`: 목(4111)과 운영 admin(3101)의 인증·글 Chromium E2E 10개
    - 규칙에 한 줄을 더한다: "admin 규칙은 `templates/nextjs-admin/AGENTS.md`, 설계는 `docs/superpowers/specs/2026-11-28-nextjs-admin-astryx-design.md`를 따른다. 화면은 `@/admin`만 가져오고 Astryx 컴포넌트·토큰으로만 짠다."
  - `.github/workflows/ci.yml`: `nextjs-admin` 작업(D13)을 되살린다. `git show bb723db -- .github/workflows/ci.yml`의 지운 작업과 같다. 작업 디렉터리는 `templates/nextjs-admin`이고, 단계는 `pnpm check`, `pnpm test:e2e`(`E2E_TARGET: mock`), `docker build --tag ai-template-nextjs-admin:ci .`다.
- Modify(템플릿):
  - `AGENTS.md`
    - 명령 표와 구조 표. 구조는 `src/admin`, `src/providers`, `src/resources`, `src/bff`, `src/app`, `src/lib`, `messages`, `contract`, `scripts`, `e2e`다.
    - 규칙
      - 화면은 `@/admin`만 가져온다.
      - 원시 요소·CSS·하드코딩 값은 린트가 막는다.
      - BFF 허용 목록은 `src/bff/routes.ts`에 경로를 더한다.
      - 리소스는 `defineResource`로 선언하고 `src/resources/index.ts`에 등록한다.
      - ra-core 문서의 예제는 import만 `@/admin`으로 바꿔 쓴다.
    - 고정 앱 계약 표, ASTRYX 블록
  - `README.md`, `docs/architecture.md`
    - `docs/architecture.md`의 내용: 요청 흐름(브라우저 → `/bff/*` → API), 세션·갱신·CSRF 규칙, Task 9–12 부품의 "MUI와 다른 점" 표
  - `docs/stack.md`
    - 버전 표를 넣는다.
    - "Astryx는 StyleX 빌드 플러그인 없이 미리 빌드한 CSS(`reset.css`, `astryx.css`, 테마 CSS)를 `src/app/globals.css`에서 불러온다"는 경로를 적는다(§11).
    - D14 결과를 적는다.

- [ ] **Step 1: 문서와 CI를 고친다.**
- [ ] **Step 2: Astryx 진단을 한 번 돌린다.** `pnpm --dir templates/nextjs-admin build` 뒤 `pnpm --dir templates/nextjs-admin exec astryx doctor --built .`이 종료 코드 0이어야 한다. 경고(원시 요소·사용자 스타일)가 나오면 그 화면 코드를 Astryx 컴포넌트로 고친다.
- [ ] **Step 3: 전체를 확인한다.**
  1. `pnpm sync`를 돌린 뒤 `git status --short`가 빈 출력이다(사본 일치, §9.2).
  2. `pnpm check`가 성공 한 줄이다.
  3. `pnpm --dir templates/nextjs-admin check`가 성공 한 줄이다.
  4. `pnpm --dir templates/nextjs-admin test:e2e`가 10 passed다.
  5. `pnpm --dir templates/nextjs check`와 `pnpm --dir templates/nextjs test:e2e`가 그대로 통과한다(web 회귀).
  6. `pnpm tool actionlint`가 통과한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `docs(nextjs-admin): admin 명령·구조·CI 연결과 화면층 문서`다.
