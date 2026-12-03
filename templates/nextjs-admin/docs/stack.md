# 버전과 공식 문서

먼저 설치된 버전의 문서를 읽는다. Next.js는 `node_modules/next/dist/docs`, Astryx는 `pnpm exec astryx docs <주제>`·`astryx component <Name>`이 기준이다.
의존성은 `package.json`에 정확히 고정하고 lockfile을 커밋한다. pnpm의 `minimumReleaseAge: 1440`으로 공개 후 하루가 지난 버전만 설치한다. `overrides.typescript`는 6.0.3이다.

| 도구                                                                                    | 버전                              | 문서                                                                                                                                                          |
| --------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js / pnpm                                                                          | 24 LTS / 12.6.0                   | [Node](https://nodejs.org/docs/latest-v24.x/api/), [pnpm](https://pnpm.io/settings)                                                                           |
| Next.js / eslint-config-next / @next/env                                                | 16.3.8                            | 설치된 `node_modules/next/dist/docs`, [Next](https://nextjs.org/docs)                                                                                         |
| React / React DOM                                                                       | 19.3.0                            | [React](https://react.dev/reference/react)                                                                                                                    |
| ra-core / ra-i18n-polyglot / ra-language-english                                        | 5.15.7                            | [react-admin](https://marmelab.com/react-admin/documentation.html), [소스 v5.15.7](https://github.com/marmelab/react-admin/tree/v5.15.7/packages)             |
| react-router / react-router-dom                                                         | 7.18.7                            | [React Router](https://reactrouter.com/home)                                                                                                                  |
| @tanstack/react-query                                                                   | 5.108.4                           | [TanStack Query](https://tanstack.com/query/v5/docs/framework/react/overview)                                                                                 |
| react-hook-form                                                                         | 7.92.0                            | [React Hook Form](https://react-hook-form.com/docs)                                                                                                           |
| @astryxdesign/core / theme-neutral / cli                                                | 0.7.17                            | `pnpm exec astryx docs`                                                                                                                                       |
| @stylexjs/stylex                                                                        | 0.19.2                            | [StyleX](https://stylexjs.com/docs/learn/) (Astryx 런타임 의존성. 앱은 StyleX를 컴파일하지 않는다)                                                            |
| lucide-react                                                                            | 1.49.0                            | [Lucide](https://lucide.dev/guide/packages/lucide-react) (react-admin 기본 아이콘 자리의 `ra:*` 그림. web과 같은 버전)                                        |
| dompurify                                                                               | 3.5.0                             | [DOMPurify](https://github.com/cure53/DOMPurify) (react-admin처럼 `RichTextField`가 HTML을 정화한다)                                                          |
| @tiptap/core·pm·react·starter-kit·extension-color·highlight·image·text-align·text-style | 3.35.1                            | [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview) (ra-input-rich-text처럼 `RichTextInput` 편집기와 툴바)                                      |
| TypeScript                                                                              | 6.0.3                             | [TypeScript](https://www.typescriptlang.org/docs/)                                                                                                            |
| Zod                                                                                     | 4.6.5                             | [Zod](https://zod.dev/api)                                                                                                                                    |
| jose                                                                                    | 6.2.12                            | [JWE 암호화](https://github.com/panva/jose/blob/v6.2.12/docs/jwt/encrypt/classes/EncryptJWT.md)                                                               |
| next-intl                                                                               | 4.14.7                            | [next-intl](https://next-intl.dev/docs/usage/configuration) (공유 서버 코드의 타입·`routing`용)                                                               |
| openapi-typescript / openapi-fetch                                                      | 7.13.0 / 0.17.0                   | [타입 생성](https://openapi-ts.dev/), [클라이언트](https://openapi-ts.dev/openapi-fetch/api)                                                                  |
| socket.io-client                                                                        | 4.8.4                             | [Socket.IO](https://socket.io/docs/v4/)                                                                                                                       |
| server-only / yaml                                                                      | 0.0.1 / 2.9.1                     | [서버 전용 모듈](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning), [YAML](https://eemeli.org/yaml/) |
| ESLint / typescript-eslint                                                              | 10.11.0 / 8.71.0                  | [ESLint](https://eslint.org/docs/latest/), [typescript-eslint](https://typescript-eslint.io/)                                                                 |
| eslint-plugin-boundaries / @eslint/compat                                               | 7.2.0 / 2.1.1                     | [Boundaries](https://www.jsboundaries.dev/docs/overview/), [ESLint 호환 도구](https://github.com/eslint/rewrite/tree/main/packages/compat)                    |
| Prettier / tsx                                                                          | 3.9.9 / 4.23.15                   | [Prettier](https://prettier.io/docs/), [tsx](https://tsx.is/)                                                                                                 |
| Vitest                                                                                  | 5.0.1                             | [Vitest](https://vitest.dev/guide/)                                                                                                                           |
| Testing Library React / user-event / jsdom / @types/jsdom                               | 16.3.3 / 14.6.7 / 30.1.1 / 30.0.0 | [컴포넌트](https://testing-library.com/docs/react-testing-library/intro/), [jsdom](https://github.com/jsdom/jsdom)                                            |
| @playwright/test / @playwright/cli                                                      | 1.63.0 / 0.1.22                   | [E2E](https://playwright.dev/docs/intro)                                                                                                                      |
| @types/node / @types/react / @types/react-dom                                           | 24.13.6 / 19.3.0 / 19.3.0         | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                                                                                         |
| lefthook                                                                                | 2.1.14                            | [lefthook](https://lefthook.dev/)                                                                                                                             |
| @typespec/compiler / @typespec/http / @typespec/openapi / @typespec/openapi3            | 1.16.0                            | [TypeSpec](https://typespec.io/docs/)                                                                                                                         |
| hono / @hono/node-server                                                                | 4.13.11 / 2.1.3                   | [Hono Node](https://hono.dev/docs/getting-started/nodejs)                                                                                                     |
| ajv / ajv-formats / socket.io(목)                                                       | 8.20.0 / 3.0.1 / 4.8.4            | [Ajv](https://ajv.js.org/)                                                                                                                                    |

계약과 목의 의존성은 사본 package.json의 정확한 pin을 유지한다. 목의 `@ai-template/contract: workspace:*`는 이 프로젝트 안의 TypeSpec 사본만 가리킨다.

Next의 관리 지침 삽입은 `agentRules: false`로 끈다. Next 설정이 가져오는 React 플러그인은 ESLint 10의 context API를 아직 지원하지 않아 `@eslint/compat`의 `fixupConfigRules`로 감싼다.

## Astryx

- Astryx는 StyleX 빌드 플러그인 없이 미리 빌드한 CSS(`reset.css`, `astryx.css`, 테마 CSS)를 불러온다. `src/app/globals.css`가 `@astryxdesign/core/reset.css`·`astryx.css`를, `astryx theme add`가 만든 `src/astryx-themes.ts`가 로컬 테마 `src/themes/slate/`의 `slate.css`·`slate.fonts.css`(`@fontsource/inter`)를 불러온다. `slate`는 neutral을 바탕으로 만들어 `@astryxdesign/theme-neutral`을 가져온다. 화면 코드는 CSS를 가져오지 않는다.
- Astryx 한국어(D14): `@astryxdesign/core/locales/ko-KR.generated.js`가 있다. `Admin`이 `InternationalizationProvider`에 현재 ra 로케일과 `{ ko: koKR }`를 넘겨 Pagination·Table·Selector 같은 Astryx 내부 문구도 한국어로 보인다. 영어는 Astryx에 들어 있다.
- 기본 아이콘은 lucide-react 그림을 `withRaIcons`가 Admin 테마의 `ra:*` 이름으로 등록한 것이다. 다른 `Theme` 아래에서는 사라진다([아키텍처](architecture.md#기본-아이콘과-기본-버튼m2-task-3)). neutral 테마의 `neutralIconRegistry`는 연결하지 않는다.
- `astryx doctor --built .`는 경고만 내고 실패하지 않으므로 CI가 E2E 빌드 뒤에 돌려 경고를 확인한다. 이 빌드에는 `/e2e-fixtures` 경로가 들어 있으며 경고는 통과로 본다. 전체 `pnpm check`에는 빌드 없는 `astryx doctor`가 `harness` 앞 단계로 있고, 빠른 검사에는 없다. CLI는 purity의 처음 5건만 출력하므로 전체는 CLI의 `api/doctor/built-checks.mjs`의 `scanBuilt(".", [...]).findings`로 본다. M2 마감(Task 25d) 결과는 실패 0, 경고 3이다(테마 모듈 사용을 증명하지 못함 2, purity 328건).
  - purity 328건: `src/admin` 부품의 `className` 전달 167, 테스트 파일의 `className` 7·원시 요소 148·원시 `<svg>` 5, `src/app/layout.tsx`의 `globals.css` 가져오기 1이다. 마지막은 Astryx 기본 CSS를 앱 전역 스타일시트에서 한 번 불러오라는 Astryx 권장(`core-stylesheets` 통과)이라 그대로 둔다. `src/resources`·`src/app` 화면에는 원시 요소·`className`이 없다. `RichTextField`의 `section.ra-rich-text`(D7)는 Astryx 대응 컴포넌트가 없어 경고되지 않는다.
  - 테마 경고는 앱이 테마를 `<Theme>`이 아닌 `<Admin theme>`으로 넘겨 도구가 `src/astryx-themes.ts` 사용을 알아보지 못하기 때문이다.

## 공식 skill

원문은 `.claude/skills/`에 보존하며 고정 출처·파일별 SHA-256은 `scripts/skills/sources.json`에 둔다. 복원은 `pnpm skills:sync`다.

| skill          | 고정 원본                                                                                                                                                                  | 사본                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| next-dev-loop  | [Next.js v16.3.8](https://github.com/vercel/next.js/tree/b0fad0d45eb4c4430fda5eeeb442e8a5af08a5f6/skills/next-dev-loop), commit `b0fad0d45eb4c4430fda5eeeb442e8a5af08a5f6` | [SKILL.md](../.claude/skills/next-dev-loop/SKILL.md)  |
| playwright-cli | [@playwright/cli 0.1.22](https://registry.npmjs.org/@playwright%2fcli/0.1.22)의 `skills/playwright-cli/` 전체                                                              | [SKILL.md](../.claude/skills/playwright-cli/SKILL.md) |

Playwright CLI는 `pnpm exec playwright-cli`를 쓰며 E2E의 `pnpm exec playwright`와 구분한다. skill 사본은 별도 브라우저 도구의 설치·사용 권한을 부여하지 않는다. 사용자의 세션 도구 규칙을 먼저 따른다. `.mcp.json`은 next-devtools-mcp만 유지한다.

## 실행과 검증

[Dockerfile](../Dockerfile)은 Node `24.19.0-bookworm-slim`, pnpm 12.6.0과 UID/GID 10001을 쓴다. 이미지 빌드는 `NEXT_OUTPUT=standalone`, 일반 빌드·E2E는 `next start`다. 실행 설정은 [아키텍처](architecture.md#실행과-이미지)를 따른다.

CI는 `pnpm exec playwright install --with-deps chromium`으로 Chromium과 Linux 시스템 의존성을 설치한다. `pnpm setup`은 로컬 Chromium을 설치한다. 관리 E2E는 실제 목과 Chromium의 인증·글·실시간·사용자·역할·감사 로그·파일·부품 26개다. [E2E 규칙](../e2e/AGENTS.md)을 따른다. Docker 이미지는 CI에서 확인한다.

### 알려진 peer 경고

2026-10-01에 `pnpm peers check`와 각 패키지의 `pnpm view <패키지> versions`, `time`, `<패키지>@<버전> peerDependencies`로 확인했다. 아래는 버전 순으로 가장 최근 안정 릴리스 5개씩이며, 모두 공개 후 하루가 지났다. 최신 안정 릴리스에도 ESLint 10.11.0 또는 TypeScript 6.0.3을 포함하는 peer 선언이 없어 현재 pin을 유지한다.

| 패키지                 | 확인한 안정 버전                       | 최신 버전 공개 시각(UTC) | 최신 버전의 peer 선언                                                    |
| ---------------------- | -------------------------------------- | ------------------------ | ------------------------------------------------------------------------ |
| eslint-plugin-import   | 2.29.0, 2.29.1, 2.30.0, 2.31.0, 2.32.0 | 2025-06-20 21:59:09.822  | eslint: `^2 \|\| ^3 \|\| ^4 \|\| ^5 \|\| ^6 \|\| ^7.2.0 \|\| ^8 \|\| ^9` |
| eslint-plugin-jsx-a11y | 6.8.0, 6.9.0, 6.10.0, 6.10.1, 6.10.2   | 2024-10-26 04:45:18.067  | eslint: `^3 \|\| ^4 \|\| ^5 \|\| ^6 \|\| ^7 \|\| ^8 \|\| ^9`             |
| eslint-plugin-react    | 7.37.1, 7.37.2, 7.37.3, 7.37.4, 7.37.5 | 2025-04-03 20:01:15.958  | eslint: `^3 \|\| ^4 \|\| ^5 \|\| ^6 \|\| ^7 \|\| ^8 \|\| ^9.7`           |
| openapi-typescript     | 7.9.1, 7.10.0, 7.10.1, 7.12.0, 7.13.0  | 2026-02-11 16:02:25.378  | typescript: `^5.x`                                                       |

이 선언 범위 차이 때문에 `pnpm peers check`는 실패한다. 린트·타입·계약 생성 검사와 E2E에서는 동작하며, React 플러그인의 context API는 `@eslint/compat`으로 보완한다. 경고를 없애기 위한 peer 허용 규칙이나 강제 override는 두지 않는다. 상위 패키지가 지원 범위를 넓힌 안정 버전을 내면 하루 뒤 실제 검사로 확인하고 정확한 pin으로 갱신한다.
