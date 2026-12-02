# Next.js admin

ra-core와 Astryx로 만드는 관리 BFF 템플릿이다. Node 24와 pnpm 12.6.0을 쓴다.

## 명령

| 명령                             | 하는 일                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm setup`                     | 고정 설치·환경 키 보충·독립 git hook·Chromium 준비                                             |
| `pnpm dev`                       | 단독 admin(3001)·목(4011), 백엔드 모드는 admin만 실행                                          |
| `pnpm check`                     | 포맷·린트·타입·단위·통합·생성물·i18n·계약·Astryx 진단·하네스                                   |
| `pnpm check --fast -- <파일...>` | Stop hook의 빠른 검사                                                                          |
| `pnpm fix`                       | 포맷·자동 수정 가능한 린트                                                                     |
| `pnpm test`                      | Vitest 단위·실제 목 통합 검사                                                                  |
| `pnpm test:e2e`                  | 목(4111)과 운영 admin(3101)의 인증·글·실시간·사용자·역할·감사 로그·파일·부품 Chromium E2E 26개 |
| `pnpm gen`                       | TypeSpec·목·API·에러·실시간 타입 생성                                                          |
| `pnpm gen:resource <이름>`       | 계약에서 리소스 선언을 만들고 골든 posts 화면·등록·문구를 복사한다                             |
| `pnpm skills:sync`               | 공식 skill 사본 복원                                                                           |
| `pnpm tool <이름>`               | 버전을 고정한 외부 도구 실행                                                                   |
| `pnpm build`, `pnpm start`       | 운영 빌드·서버(3001)                                                                           |
| `pnpm exec astryx <명령>`        | Astryx 컴포넌트·hook·문서·테마 조회. 컴포넌트를 쓰기 전에 확인한다                             |

`test:e2e`의 기본 대상은 목이다. [E2E 규칙](e2e/AGENTS.md)을 따른다.

## 구조

| 경로                   | 내용                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/admin/`           | 화면층. react-admin 5.15.7과 같은 이름·props의 Astryx 부품. 화면은 `@/admin`만 가져온다                                                                                   |
| `src/admin/parity/`    | react-admin 5.15.7 1:1 목록 JSON과 진입점·문서 예제 대조 테스트. 이름을 더하거나 빼면 [아키텍처](docs/architecture.md#11-목록)를 따른다                                   |
| `src/providers/`       | ra-core의 dataProvider(JSON:API)·authProvider·i18nProvider와 리소스 선언 `defineResource`                                                                                 |
| `src/resources/`       | 리소스 선언과 화면. 글 골든 `posts/`, 사용자 관리 `users/`, 역할·권한 `roles/`·`permissions/`, 감사 로그 `audit-logs/`, 파일 `files/`. `index.ts`에 등록한다              |
| `src/bff/`             | 서버 전용 BFF. 허용 경로 `routes.ts`, 세션·출처·로케일·오류                                                                                                               |
| `src/app/`             | Next 루트 레이아웃, `/bff/*` route, 관리 화면 진입점 `admin-app.tsx`, `globals.css`                                                                                       |
| `src/proxy.ts`         | 만료 60초 전 세션 갱신                                                                                                                                                    |
| `src/lib/`             | API·세션·실시간·i18n·환경 스키마 공통 기반                                                                                                                                |
| `src/astryx-themes.ts` | `astryx theme add`가 만드는 테마 등록. 직접 고치지 않는다                                                                                                                 |
| `themes/`              | Astryx 테마 편집기 원본. 앱 테마는 `slate`(기본) 하나다. 편집기가 만드는 파일은 직접 고치지 않고 `editor set slate …`로 바꾼다. 손으로 고치는 것은 `slate.theme.ts`뿐이다 |
| `src/themes/`          | 테마 편집기·`theme add`가 만드는 앱 사본. 직접 고치지 않는다                                                                                                              |
| `messages/`            | 앱 문구(ko/en, polyglot `%{x}`), `messages/shared/`의 공통 문구·에러 번역                                                                                                 |
| `contract/`            | 독립 TypeSpec·목·OpenAPI                                                                                                                                                  |
| `scripts/`             | 하네스·생성·린트·테스트 실행기                                                                                                                                            |
| `e2e/`                 | 브라우저 흐름                                                                                                                                                             |
| `.claude/`, `docs/`    | hook·공식·작업 skill·버전 문서·[아키텍처](docs/architecture.md)·레시피                                                                                                    |

## 규칙

- 먼저 [설치 버전 문서](docs/stack.md)를 읽는다. Next.js 문서는 `node_modules/next/dist/docs`다. `agentRules: false`를 유지한다.
- 브라우저는 백엔드 API를 직접 부르지 않는다. 토큰은 서버의 암호화 쿠키에만 둔다. 개발 `admin-session`, 운영 `__Host-admin-session`이다.
- Astryx 사용법은 추측하지 않는다. 컴포넌트를 쓰기 전에 `pnpm exec astryx component <Name>`으로 props를 확인한다.
- 화면(`src/resources/**`)은 `@/admin`만 가져온다. ra-core·Astryx를 직접 가져오지 않는다. 조립은 `src/app/admin-app.tsx`가 한다.
- `src/admin/**`·`src/resources/**`의 원시 `<div>`·`<span>`·`<section>`, `style`, 가져온 CSS, 하드코딩한 색·px는 린트가 막는다. 원시 `<section>`의 예외는 `RichTextField`의 `section.ra-rich-text`(D7)와 숨긴 탭 패널 `src/admin/core/TabPanel.tsx`(G17) 둘이다. Astryx 컴포넌트 props와 토큰으로 짠다. 화면 코드는 CSS를 가져오지 않는다. Astryx 기본 CSS는 `src/app/globals.css`, 테마·글꼴 CSS는 `src/astryx-themes.ts`가 불러온다.
- 브라우저가 부를 BFF 경로는 `src/bff/routes.ts`의 `proxyRoutes`에 계약 경로와 메서드를 더해 연다. 허용 목록 밖은 404·405다. BFF가 직접 부르는 경로(`bffOwnedRoutes`)는 `{id}`에 걸려도 404다.
- 새 리소스는 [리소스 추가](docs/recipes/add-resource.md)대로 계약을 먼저 넓히고 `pnpm gen:resource`로 만든다. 화면층 부품은 [부품 추가](docs/recipes/add-component.md)대로 react-admin과 1:1로 더한다.
- 리소스는 `src/providers/resource.ts`의 `defineResource`로 선언하고 `src/resources/index.ts`의 `declarations`와 `resources`에 하나씩 더한다. `src/app/admin-app.tsx`가 `resources`를 차례로 `<Resource>`로 붙인다.
- 리소스의 `index.tsx`에 메뉴 아이콘 `icon: resourceIcons.<그림>`과 그룹 `options: { group: "content" | "users" | "system" }`을 선언하고, `messages/{ko,en}.json`에 `resources.<이름>.description`(제목 아래 설명)을 둔다. 새 그룹은 `menu.groups.<그룹>` 문구도 더한다. 상태 열은 `StatusField`(선택지 `color`), 행 끝은 `RowActions` 열이다.
- ra-core·react-admin 문서의 예제는 import만 `@/admin`으로 바꿔 쓴다. react-admin과 다른 점은 [아키텍처](docs/architecture.md#mui와-다른-점)에 있다.
- `src/lib/api`, `src/lib/session`에는 `import "server-only"`를 둔다. 제품 코드는 테스트 지원을 가져오지 않는다.
- 로딩은 스피너·스켈레톤만 쓴다. 로딩 문구는 쓰지 않는다.
- `.env`를 읽거나 출력하지 않는다. 키는 `.env.example`과 `src/lib/env.ts`에서 확인한다.
- 생성물은 직접 고치지 않는다. TypeSpec·목 수기 소스를 고치고 `pnpm gen`한다. [계약 확장](docs/recipes/change-contract.md)을 따른다.
- 의존성은 정확히 고정하고 `minimumReleaseAge: 1440`을 유지한다. 공식 skill은 `pnpm skills:sync`로 복원한다.
- 소스 400줄·테스트 600줄을 넘기지 않는다. 억제 주석에는 같은 줄의 `사유: 설명`, 테스트 가짜 비밀에는 `betterleaks:allow 사유: 설명`을 단다.
- 템플릿 밖의 파일을 참조하지 않는다. hook을 끄거나 `--no-verify`를 쓰지 않는다. 커밋은 영문 Conventional Commits이며 AI 태그·트레일러를 쓰지 않는다.

## 고정 앱 계약

기반 코드가 가져오는 앱 파일은 아래와 같다. 경로와 내보내기를 유지한다.

| 파일                                   | 계약                                                |
| -------------------------------------- | --------------------------------------------------- |
| `app.config.json`                      | 앱 이름과 dev·mock·e2e·e2eMock 포트                 |
| `messages/en.json`, `messages/ko.json` | 공통 카탈로그와 겹치지 않는 앱 문구                 |
| `e2e/targets/app.ts`                   | `appEnvironment`, `mockEnvironment`, `extendTarget` |
| `scripts/check/steps.ts`               | `assembleSteps`, `ContractInputs`                   |
| `scripts/skills/sources.json`          | 공식 skill의 고정 출처와 파일 해시                  |
| `scripts/test/e2e-app.ts`              | `extraE2eEnv`                                       |
| `src/lib/env.ts`                       | `envSchema`                                         |
| `src/lib/session/routes.ts`            | `isProtectedPath`                                   |

`.claude/settings.json`의 exec hook·명령 권한·환경 읽기와 생성물 편집 차단, strict tsconfig와 `@/*` 별칭, check의 `types`·`harness` 이름, Vitest의 `mockBaseUrl`, start의 dev 포트, 환경 예시의 dev·mock 포트도 유지한다.

## 완료 기준

`pnpm check`를 통과해야 끝난다. 실행 코드 변경은 `pnpm build`, 사용자 흐름은 `pnpm test:e2e`도 확인한다. E2E·build·check는 차례로 실행하고 시작한 서버는 모두 종료한다. `test:e2e`가 남긴 `.next`에는 `/e2e-fixtures`가 있으므로 `pnpm start` 전에 `pnpm build`한다.

<!-- prettier-ignore-start -->
<!-- ASTRYX:START -->
Astryx v0.7.17 · 174 components
CLI: run every command as `pnpm exec astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- THEMES: palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app (`editor set <name> spacing tight`), never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page: `editor how "<ask>"` names the `set … --on <part>` line. No app yet: `astryx experimental theme preview app <dir>` makes a starter app that shows the theme. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` (takes pictures of real components) and open the PNGs it writes; a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
<!-- prettier-ignore-end -->
