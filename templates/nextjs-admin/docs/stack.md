# 버전과 공식 문서

먼저 설치된 버전의 문서를 읽는다. Next.js는 `node_modules/next/dist/docs`, Astryx는 `pnpm exec astryx docs <주제>`·`astryx component <Name>`이 기준이다.
의존성은 `package.json`에 정확히 고정하고 lockfile을 커밋한다. pnpm의 `minimumReleaseAge: 1440`으로 공개 후 하루가 지난 버전만 설치한다. `overrides.typescript`는 6.0.3이다.

| 도구                                                                         | 버전                              | 문서                                                                                                                                                          |
| ---------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js / pnpm                                                               | 24 LTS / 12.6.0                   | [Node](https://nodejs.org/docs/latest-v24.x/api/), [pnpm](https://pnpm.io/settings)                                                                           |
| Next.js / eslint-config-next / @next/env                                     | 16.3.8                            | 설치된 `node_modules/next/dist/docs`, [Next](https://nextjs.org/docs)                                                                                         |
| React / React DOM                                                            | 19.3.0                            | [React](https://react.dev/reference/react)                                                                                                                    |
| ra-core / ra-i18n-polyglot / ra-language-english                             | 5.15.7                            | [react-admin](https://marmelab.com/react-admin/documentation.html), [소스 v5.15.7](https://github.com/marmelab/react-admin/tree/v5.15.7/packages)             |
| react-router / react-router-dom                                              | 7.18.7                            | [React Router](https://reactrouter.com/home)                                                                                                                  |
| @tanstack/react-query                                                        | 5.108.4                           | [TanStack Query](https://tanstack.com/query/v5/docs/framework/react/overview)                                                                                 |
| react-hook-form                                                              | 7.92.0                            | [React Hook Form](https://react-hook-form.com/docs)                                                                                                           |
| @astryxdesign/core / theme-neutral / cli                                     | 0.7.17                            | `pnpm exec astryx docs`                                                                                                                                       |
| @stylexjs/stylex                                                             | 0.19.2                            | [StyleX](https://stylexjs.com/docs/learn/) (Astryx 런타임 의존성. 앱은 StyleX를 컴파일하지 않는다)                                                            |
| TypeScript                                                                   | 6.0.3                             | [TypeScript](https://www.typescriptlang.org/docs/)                                                                                                            |
| Zod                                                                          | 4.6.5                             | [Zod](https://zod.dev/api)                                                                                                                                    |
| jose                                                                         | 6.2.12                            | [JWE 암호화](https://github.com/panva/jose/blob/v6.2.12/docs/jwt/encrypt/classes/EncryptJWT.md)                                                               |
| next-intl                                                                    | 4.14.7                            | [next-intl](https://next-intl.dev/docs/usage/configuration) (공유 서버 코드의 타입·`routing`용)                                                               |
| openapi-typescript / openapi-fetch                                           | 7.13.0 / 0.17.0                   | [타입 생성](https://openapi-ts.dev/), [클라이언트](https://openapi-ts.dev/openapi-fetch/api)                                                                  |
| socket.io-client                                                             | 4.8.4                             | [Socket.IO](https://socket.io/docs/v4/)                                                                                                                       |
| server-only / yaml                                                           | 0.0.1 / 2.9.1                     | [서버 전용 모듈](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning), [YAML](https://eemeli.org/yaml/) |
| ESLint / typescript-eslint                                                   | 10.11.0 / 8.71.0                  | [ESLint](https://eslint.org/docs/latest/), [typescript-eslint](https://typescript-eslint.io/)                                                                 |
| eslint-plugin-boundaries / @eslint/compat                                    | 7.2.0 / 2.1.1                     | [Boundaries](https://www.jsboundaries.dev/docs/overview/), [ESLint 호환 도구](https://github.com/eslint/rewrite/tree/main/packages/compat)                    |
| Prettier / tsx                                                               | 3.9.9 / 4.23.15                   | [Prettier](https://prettier.io/docs/), [tsx](https://tsx.is/)                                                                                                 |
| Vitest                                                                       | 5.0.1                             | [Vitest](https://vitest.dev/guide/)                                                                                                                           |
| Testing Library React / user-event / jsdom / @types/jsdom                    | 16.3.3 / 14.6.7 / 30.1.1 / 30.0.0 | [컴포넌트](https://testing-library.com/docs/react-testing-library/intro/), [jsdom](https://github.com/jsdom/jsdom)                                            |
| @playwright/test / @playwright/cli                                           | 1.63.0 / 0.1.22                   | [E2E](https://playwright.dev/docs/intro)                                                                                                                      |
| @types/node / @types/react / @types/react-dom                                | 24.13.6 / 19.3.0 / 19.3.0         | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                                                                                         |
| lefthook                                                                     | 2.1.14                            | [lefthook](https://lefthook.dev/)                                                                                                                             |
| @typespec/compiler / @typespec/http / @typespec/openapi / @typespec/openapi3 | 1.16.0                            | [TypeSpec](https://typespec.io/docs/)                                                                                                                         |
| hono / @hono/node-server                                                     | 4.13.11 / 2.1.3                   | [Hono Node](https://hono.dev/docs/getting-started/nodejs)                                                                                                     |
| ajv / ajv-formats / socket.io(목)                                            | 8.20.0 / 3.0.1 / 4.8.4            | [Ajv](https://ajv.js.org/)                                                                                                                                    |

계약과 목의 의존성은 사본 package.json의 정확한 pin을 유지한다. 목의 `@ai-template/contract: workspace:*`는 이 프로젝트 안의 TypeSpec 사본만 가리킨다.

Next의 관리 지침 삽입은 `agentRules: false`로 끈다. Next 설정이 가져오는 React 플러그인은 ESLint 10의 context API를 아직 지원하지 않아 `@eslint/compat`의 `fixupConfigRules`로 감싼다.

## Astryx

- Astryx는 StyleX 빌드 플러그인 없이 미리 빌드한 CSS(`reset.css`, `astryx.css`, 테마 CSS)를 불러온다. `src/app/globals.css`가 `@astryxdesign/core/reset.css`·`astryx.css`를, `astryx theme add`가 만든 `src/astryx-themes.ts`가 `@astryxdesign/theme-neutral/theme.css`·`fonts.css`를 불러온다. 화면 코드는 CSS를 가져오지 않는다.
- Astryx 한국어(D14): `@astryxdesign/core/locales/ko-KR.generated.js`가 있다. `Admin`이 `InternationalizationProvider`에 현재 ra 로케일과 `{ ko: koKR }`를 넘겨 Pagination·Table·Selector 같은 Astryx 내부 문구도 한국어로 보인다. 영어는 Astryx에 들어 있다.
- 설치된 아이콘 세트가 없다(`astryx experimental icon`). 버튼의 기본 아이콘은 비워 두고 `icon` prop으로 받는다.
- `astryx doctor --built .`은 경고만 내므로 check 단계가 아니다. 화면을 크게 바꾼 뒤 `pnpm build`와 함께 한 번 돌린다. M1 결과는 실패 0이다. 남은 경고는 세 가지다. `src/admin` 부품이 react-admin처럼 받은 `className`을 넘기는 것, 테스트 파일의 원시 요소, 그리고 앱이 테마를 `<Theme>`이 아닌 `<Admin theme>`으로 넘겨 도구가 `src/astryx-themes.ts` 사용을 알아보지 못하는 것이다. 화면 코드(`src/resources`, `src/app`)에는 경고가 없다.

## 공식 skill

원문은 `.claude/skills/`에 보존하며 고정 출처·파일별 SHA-256은 `scripts/skills/sources.json`에 둔다. 복원은 `pnpm skills:sync`다.

| skill          | 고정 원본                                                                                                                                                                  | 사본                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| next-dev-loop  | [Next.js v16.3.8](https://github.com/vercel/next.js/tree/b0fad0d45eb4c4430fda5eeeb442e8a5af08a5f6/skills/next-dev-loop), commit `b0fad0d45eb4c4430fda5eeeb442e8a5af08a5f6` | [SKILL.md](../.claude/skills/next-dev-loop/SKILL.md)  |
| playwright-cli | [@playwright/cli 0.1.22](https://registry.npmjs.org/@playwright%2fcli/0.1.22)의 `skills/playwright-cli/` 전체                                                              | [SKILL.md](../.claude/skills/playwright-cli/SKILL.md) |

Playwright CLI는 `pnpm exec playwright-cli`를 쓰며 E2E의 `pnpm exec playwright`와 구분한다. skill 사본은 별도 브라우저 도구의 설치·사용 권한을 부여하지 않는다. 사용자의 세션 도구 규칙을 먼저 따른다. `.mcp.json`은 next-devtools-mcp만 유지한다.

## 실행과 검증

[Dockerfile](../Dockerfile)은 Node `24.19.0-bookworm-slim`, pnpm 12.6.0과 UID/GID 10001을 쓴다. 이미지 빌드는 `NEXT_OUTPUT=standalone`, 일반 빌드·E2E는 `next start`다. 실행 설정은 [아키텍처](architecture.md#실행과-이미지)를 따른다.

CI는 `pnpm exec playwright install --with-deps chromium`으로 Chromium과 Linux 시스템 의존성을 설치한다. `pnpm setup`은 로컬 Chromium을 설치한다. 관리 E2E는 실제 목과 Chromium의 인증·글 10개다. [E2E 규칙](../e2e/AGENTS.md)을 따른다. Docker 이미지는 CI에서 확인한다.
