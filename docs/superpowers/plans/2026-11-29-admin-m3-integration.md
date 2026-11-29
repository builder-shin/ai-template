# admin M3: 저장소 연결 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** M2까지 만든 `templates/nextjs-admin`을 저장소의 나머지와 잇는다. 범위는 다음과 같다.

- 루트 `pnpm admin-e2e <fastapi|nestjs>`: 전용 백엔드 스택에서 템플릿 E2E 전부를 실행한다.
- create CLI: 단독 `--template nextjs-admin`과 조합 `--api fastapi|nestjs --admin [--web] [--mobile]`
- CI: admin E2E 두 백엔드 작업, create 작업의 admin 경로, admin 작업의 `astryx doctor --built .`
- web·admin 공통 의존성·allowBuilds 검사, 문서
- M1·M2 ledger가 M3로 넘긴 항목 전부(아래 "미룬 항목 배정")

**Architecture:**

- 지운 연결 코드는 커밋 `bb723db`(chore: nextjs-admin 템플릿과 연결 코드 제거)에 그대로 남아 있다. `create/`, `scripts/src/web-e2e/`, `scripts/src/verify-templates/`, `package.json`, `README.md`는 그 뒤 바뀌지 않았다. 그래서 그 경로는 역패치로 되살리고 새 admin에 맞는 곳만 고친다(D1).
- `scripts/src/web-e2e`는 이미 앱별 설정(`STACKS`)으로 나뉘어 있다. admin은 같은 실행기에 앱 하나를 더한다. 소유권·포트 검사·전용 compose·새 볼륨·정확한 이미지 태그·정리 규칙은 web과 같은 코드를 쓴다.
- 템플릿 안의 수정(갱신 오류, 출처 거절, 업로드 재사용, doctor, E2E)은 M2와 같은 계층 규칙을 따른다. web과 같은 코드는 `shared/nextjs` 원본을 고치고 `pnpm sync`한다.
- 백엔드 동작 확인은 Docker가 필요하므로 적합성 흐름(`contract/conformance`)과 admin E2E에 넣고 PR CI가 확인한다.

**Tech Stack:** M2와 같다. Next 16.3.8, React 19.3.0, ra-core 5.15.7, Astryx 0.7.17, Vitest 5.0.1, Playwright 1.63, pnpm 12.6.0, Node 24, Docker compose(PR CI만), GitHub Actions. 새 의존성은 없다.

**Spec:**

- `docs/superpowers/specs/2026-11-28-nextjs-admin-astryx-design.md`: §10 항목 3, §2.2, §3, §7.7, §8, §9.2, §9.4
- `docs/superpowers/specs/2026-10-03-create-cli-design.md`: 조합 구조(C7), 이름 규칙, 조합 명령·E2E·이미지·포트, CI 절
- 루트 `AGENTS.md`의 `pnpm new`·조합·`web-e2e`·`mobile-e2e` 규칙

## Global Constraints

- 시작 조건: M2 최종 수정 커밋이 끝나 작업 트리가 깨끗해야 한다. Task 1의 BASE는 그 HEAD다. 브랜치는 `feat/nextjs-admin`이다.
- Docker가 필요한 확인(백엔드 적합성, admin E2E의 실제 스택, 생성 프로젝트 setup·이미지·컨테이너)은 PR CI에서만 한다. 로컬에서는 `--print`와 Docker 없는 단위 시험만 돌린다.
- 개발 compose 프로젝트 `fastapi`·`joon`·`nestjs`와 그 볼륨은 쓰거나 내리지 않는다. `pnpm conformance fastapi|nestjs`는 개발 스택을 쓰므로 로컬에서 돌리지 않는다.
- `.env`는 읽거나 출력하지 않는다. 키는 `.env.example`과 `src/lib/env.ts`에서 본다.
- 계약(`contract/typespec/src/`)과 생성물은 M3에서 바꾸지 않는다. 계약 변경이 필요해 보이면 멈추고 보고한다.
- 템플릿은 저장소의 다른 폴더를 참조하지 않는다. web과 admin이 같이 쓰는 코드는 `shared/nextjs/` 원본만 고친다.
  - 새 원본 순서: `git add` → `pnpm sync` → `pnpm fix:shared <파일...>` → `pnpm sync`
  - 앱 파일을 공유로 옮길 때는 [동기화 문서](../../../scripts/src/sync/README.md)를 따른다.
- 포트(R8)는 바꾸지 않는다.

  | 대상                   | admin               | web                       | mobile(expo)       |
  | ---------------------- | ------------------- | ------------------------- | ------------------ |
  | dev·목                 | 3001·4011           | 3000·4010                 | 8081·4012          |
  | E2E·목                 | 3101·4111           | 3100·4110                 | 8082·4112          |
  | 전용 스택 API·S3·메일  | 18101·28434·28126   | 18100·28433·28125         | 18102·28435·28127  |
  | 전용 스택 OAuth        | 없음                | 28180                     | 28182              |
  | 조합 이미지 probe      | 3201→3001           | 3200→3000                 | 없음               |

  모든 값이 서로 다르다. admin과 web 전용 스택은 동시에 떠도 겹치지 않는다. 같은 앱을 두 번 띄우면 포트 검사가 거절한다.
- 의존성은 정확한 버전이다. `minimumReleaseAge: 1440`, `overrides.typescript: 6.0.3`을 유지한다.
- 화면 규칙(M2와 같다): 화면 코드는 `@/admin`만 가져오고 Astryx 컴포넌트·토큰만 쓴다. 원시 `<div>`/`<span>`, `style`, 하드코딩한 색·px는 없다. E2E 고정 화면(Task 6)에도 적용한다.
- E2E는 `templates/nextjs-admin/e2e/AGENTS.md`를 따른다. 문구는 앱 i18nProvider 카탈로그(`translator()`)에서 읽는다.
- 소스 400줄·테스트 600줄을 넘기지 않는다.
- 루트 `AGENTS.md`는 200줄 이하다(`check:agents-md`).
- `pnpm new` 시험은 저장소 밖 OS 임시 폴더의 `aitpl-` 이름을 쓰고 끝나면 지운다.
- 각 Task는 끝에 그 Task의 시험, `pnpm --dir templates/nextjs-admin check`(템플릿을 고친 Task), `pnpm --dir templates/nextjs check`(web·shared를 고친 Task), 루트 `pnpm check`를 통과한 뒤 커밋한다.
- 커밋: Conventional Commits(type·scope 영어, 요약·본문 한국어). AI 언급 trailer 없음. 작성자 `builder-shin <root.jwshin@gmail.com>`. main에 직접 커밋하지 않는다.

## 결정

| #   | 항목                      | 결정 |
| --- | ------------------------- | ---- |
| D1  | 되살리는 방법             | `git diff bb723db bb723db^ -- <경로...> \| git apply --3way`로 역패치한다. 각 Task가 경로를 정한다. `templates/nextjs-admin/**`는 절대 넣지 않는다(새 템플릿을 옛 것으로 덮는다). 옛 잠금 사본 `create/test/fixtures/nextjs-admin/pnpm-lock.yaml`과 골든 `create/test/fixtures/fastapi-output-golden.json`도 넣지 않는다. 앞의 것은 지금 템플릿 잠금을 복사하고 뒤의 것은 다시 만든다. `bb723db` 뒤에 바뀐 파일(`.github/workflows/ci.yml`, `AGENTS.md`, `.betterleaks.toml`, `docs/harness/standard.md`, `scripts/test/web-e2e/nestjs.test.ts`)은 그 커밋의 hunk를 보고 손으로 옮긴다 |
| D2  | admin-e2e 값              | 프로젝트 `ai-template-admin-e2e-<ID>`(NestJS는 `ai-template-admin-nestjs-e2e-<ID>`), 이미지 `ai-template-admin-e2e-<backend>:<ID>`, 실행 ID 변수 `ADMIN_E2E_RUN_ID`, compose `scripts/compose/nextjs-admin-e2e-{fastapi,nestjs}.yaml`, URL admin `http://localhost:3101`·API `http://127.0.0.1:18101`·S3 `28434`·Mailpit `28126`, OAuth 없음. 시드 `ADMIN_SEED = { email: "admin-e2e-admin@example.com", password: "admin-e2e-only-admin-password" }`. 백엔드 `RATE_LIMIT_{GLOBAL,LOGIN_IP,LOGIN_IDENTIFIER,REGISTRATION_IP,MAIL_IP,MAIL_EMAIL,PASSWORD_CHANGE_USER}=1000000`. 모두 `bb723db^` 값 그대로다 |
| D3  | allowBuilds               | 프론트끼리도 API와 같은 규칙을 쓴다. 키의 합집합이고, 같은 키의 값이 다르면 거절한다. `minimumReleaseAge`·`overrides`는 계속 같아야 한다. admin의 `@astryxdesign/cli`·`@astryxdesign/core: false`를 web에 넣지 않는다. web 단독 프로젝트에 쓸모없는 키가 생기기 때문이다 |
| D4  | 조합 betterleaks          | `mergeBetterleaks`는 지금 모든 allowlist의 `paths`를 조건 없는 목록 하나로 합친다. 그래서 admin의 "en.json의 비밀번호 레이블 한 줄" 예외가 조합에서 `apps/admin/messages/en.json` 파일 전체 제외로 넓어진다. 조건(`condition`·`targetRules`·`regexTarget`·`regexes`)이 있는 allowlist는 따로 두고 `paths`만 같은 규칙으로 앱 아래로 옮긴다 |
| D5  | 세션 갱신 실패            | 공유 `refreshSession`은 백엔드가 400·401·403으로 답하면 `RefreshRejectedError`로 거절한다. 그 밖의 실패(5xx, 429, 네트워크, 시간 초과)는 일시 오류다. 요청에 `AbortSignal.timeout(refreshTimeoutMs)`(10000ms)를 단다. 두 앱의 `proxy.ts`는 거절일 때만 쿠키를 지운다. 일시 오류면 쿠키를 남기고 요청을 그대로 넘긴다. 30초 메모와 single-flight는 그대로다 |
| D6  | 출처 거절 구분            | 계약 `ErrorObject.meta.params`는 `Record<string, never>`라 이유를 싣지 못한다. 그리고 두 403(출처 거절·관리 권한 없음)은 모두 BFF가 만든다. 그래서 계약을 바꾸지 않는다. BFF의 출처 거절 응답에 헤더 `X-Bff-Reason: origin`을 단다. authProvider와 dataProvider는 이 헤더가 있는 403을 `auth.originMismatch` 문구로 바꾼다 |
| D7  | 재시도 때 고아 파일       | dataProvider가 `WeakMap<File, string>`으로 "올렸지만 리소스 저장이 실패한 File → 파일 id"를 기억한다. 같은 File로 다시 저장하면 다시 올리지 않고 그 id를 보낸다. 리소스 저장이 성공하면 그 File들을 잊는다. 서버는 바꾸지 않는다. pending 파일은 이미 24시간 뒤 정리된다(FastAPI `PENDING_TTL`, NestJS `deletePending`). 폼을 버려 남는 ready 파일 하나는 소유자 탈퇴 때 정리된다. 이 한계는 문서에 적는다 |
| D8  | Astryx doctor             | 템플릿 전체 check(`fast` 아님)에 `doctor` 단계(`astryx doctor`, 약 3초, 경고는 통과)를 둔다. `--built .`은 빌드 산출물이 필요하다. 그래서 CI `nextjs-admin` 작업에서 E2E가 빌드한 `.next` 위에 한 번 돌린다 |
| D9  | 공유 생성기 코드(G15)     | web `gen-feature/{names,transform}.ts`와 admin `gen-resource/{names,transform}.ts`를 `shared/nextjs/scripts/generator/`의 원본 하나로 합친다. 차이는 앱의 `style.ts` 매개변수로 준다. 사본 시험의 프로젝트 복사·조합 잠금 자르기는 `shared/nextjs/scripts/test/generator-copy.ts`로 옮긴다. 바이트가 같은 `e2e/realtime.ts`도 공유로 옮긴다. `scripts/check/steps.ts`는 지금 같지만 Task 4가 admin에 doctor를 더하므로 앱 소유로 둔다 |
| D10 | 부품 E2E 고정 화면        | RichTextInput·ColumnsButton·Inspector는 플랫폼 리소스 화면에 없다. 그래서 E2E 전용 경로 `/e2e-fixtures`를 둔다. 파일은 `src/app/e2e-fixtures/[[...rest]]/page.fixture.tsx`다. `next.config.ts`가 `E2E_FIXTURES === "1"`일 때만 `pageExtensions`에 `fixture.tsx`를 더한다. 운영 빌드와 Docker 이미지에는 라우트가 없다(admin catch-all이 받는다). `playwright.config.ts`의 webServer env가 `E2E_FIXTURES: "1"`을 준다 |
| D11 | E2E 수                    | 19 → 23(Task 6) → 26(Task 7). `pnpm admin-e2e`는 web-e2e처럼 필터 없이 전부 실행한다. 고정 화면 4개는 백엔드와 무관하지만 같이 돈다 |
| D12 | 백엔드 확인 위치          | 세션 폐기 이벤트 순서, `.000Z` 기간 필터, `%3A`로 인코딩한 권한 id는 적합성 흐름에 넣는다. 세 대상(mock·FastAPI·NestJS)이 같은 시험을 돌고, 백엔드 둘은 PR CI `conformance-fastapi`·`conformance-nestjs`가 확인한다. 화면 쪽 결과(로그인 이동)는 admin E2E가 세 대상에서 확인한다 |
| D13 | 조합 CI 범위              | `bb723db^`와 같다. FastAPI는 web+admin 전체(setup·check·test:e2e·이미지·컨테이너)와 admin만(루트 Node 시험·Turbo dry-run)이다. NestJS는 web+admin 전체와 admin만이다. mobile+admin은 create 단위 시험(`mobile-generation`·`mobile-policy`)만 둔다. 전체 실행은 모바일 작업 비용이 커서 더하지 않는다 |

## 미룬 항목 배정

| 출처 | 항목 | 배정 |
| --- | --- | --- |
| M1 | 조합의 프론트 allowBuilds 동일성 | Task 10(D3) |
| M1 | D2 갱신 경합·재사용 감지(FastAPI·NestJS) | **닫음(근거)**: 세 백엔드 모두 재사용을 감지해 세션을 통째로 폐기한다(NestJS `sessions.service.ts` `refresh_token_reused`, FastAPI `auth.refresh_token_reused`, 목 `sessions.ts`). 적합성 `refresh token은 한 번만 쓴다. 쓴 것을 다시 쓰면 그 세션을 통째로 폐기한다`가 CI에서 세 대상에 돈다. 프로세스 안 single-flight는 M1에 있다. 여러 인스턴스의 sticky session 요구는 두 앱 `docs/architecture.md`에 이미 있다. 인스턴스를 넘는 조율은 설계 범위 밖이다 |
| M1 | proxy.ts 일시 갱신 실패가 쿠키를 지움, 공유 refresh 시간 제한 없음 | Task 1(D5) |
| M1 | permission.denied 모호함 | Task 2(D6) |
| M1 | astryx doctor 상시 검사 | Task 4(D8) |
| M1 | CI `nextjs-admin` 작업 | **이미 있음**(`.github/workflows/ci.yml`의 `nextjs-admin`, M1 D13). Task 4가 `doctor --built` 단계를 더한다 |
| M2 | RichTextField 가두기 E2E | Task 6 |
| M2 | 재시도 때 고아 파일 재업로드 | Task 3(D7) |
| M2 | 툴바 줄바꿈·색 Popover 위치·편집기 CSS | **닫음(근거)**: M2 Task 25a가 1280·375px 스크린샷으로 확인했다(task-25a-report 줄 20). 가두기 CSS는 Task 6 E2E가 지킨다 |
| M2 | 툴바 roving focus·이미지 크기 손잡이 | Task 6 |
| M2 | ColorButtons 견본 크기·밝은 견본 테두리(25d 시각 확인) | Task 6 Step 4(스크린샷 확인, 시험 없음) |
| M2 | FilterButton 메뉴 → 저장 대화상자 초점 | Task 7 |
| M2 | ColumnsButton Popover·Inspector Drawer 실제 포인터 끌기 | Task 6 |
| M2 | FastAPI·NestJS가 끊기 전에 `session.revoked`를 보내는지 | Task 8(적합성), Task 7(화면, 세 대상) |
| M2 | `me.updated` 뒤 `admin:access` 상실 | Task 7 |
| M2 | FastAPI·NestJS의 `.000Z` 기간 필터 | Task 8 |
| M2 | 권한 id의 `:` → `%3A`(task-22-report) | Task 8 |
| M2 | 조합 betterleaks 예외 `apps/<admin>/messages/en.json` | Task 12(D4) |
| M2 | 조합 workspace 안의 생성기 사본 시험 | Task 5(잠금 자르기 단위 시험). 실제 실행은 CI `create-combo`의 조합 `pnpm check`가 admin check로 돌린다(Task 13) |
| M2 | 같은 gen-feature·gen-resource 코드를 공유로(G15) | Task 5(D9) |
| M2 | AppBar 새로고침 버튼과 선택자 충돌 | Task 14(PR CI의 admin E2E 세 대상) |
| M2 | web test:e2e, 실시간 backoff(`381a537`) | Task 14(PR CI `nextjs`) |
| M2 | 사용자 정의 경로의 로그아웃 E2E(task-20-review) | **닫음**: 템플릿에 사용자 정의 경로가 없다. 기존 화면은 Task 7이 덮는다 |

## Review Focus

1. **web·admin 잠금 병합 충돌:**
   - 위험: 두 템플릿이 따로 푼 잠금에서 같은 계약 importer·패키지의 해석이 다르다. 조합 생성이 설치 단계에서 깨지거나 한쪽 해석을 조용히 바꾼다.
   - 기대: 실제 두 잠금이 그대로 합쳐지고 두 앱의 해석이 보존된다. 다르면 키와 두 앱 이름을 말하고 생성 전에 멈춘다.
   - 시험: Task 11 `실제 세 원본 잠금을 그대로 병합하고 도구 문서 원문·모든 원본 레코드를 보존한다`(nestjs·nextjs·nextjs-admin 실제 잠금).
2. **백엔드가 잠깐 멈춘 동안의 세션 갱신:**
   - 위험: 만료 60초 전 갱신이 503·시간 초과로 실패한다. proxy가 쿠키를 지워 모든 사용자가 로그아웃된다.
   - 기대: 쿠키가 남는다. 백엔드가 401로 거절할 때만 지운다.
   - 시험: Task 1 `갱신이 일시 오류면 쿠키를 남기고 그대로 통과한다`(admin), `갱신이 일시 오류면 로그인으로 보내지 않고 쿠키를 남긴다`(web), `10초 안에 답이 없으면 요청을 끊고 일시 오류로 거절한다`.
3. **조합에서 넓어진 비밀 스캔 예외:**
   - 위험: admin의 한 줄 예외가 `apps/admin/messages/en.json` 전체 제외가 된다. 그 파일에 들어간 진짜 비밀을 pre-commit이 못 잡는다.
   - 기대: 조건부 예외는 조건·정규식째 옮겨진다.
   - 시험: Task 12 `조건부 allowlist는 경로만 앱 아래로 옮기고 조건·정규식을 유지한다`, `실제 admin 설정의 비밀번호 레이블 예외는 조건 없는 경로 목록에 들어가지 않는다`.
4. **운영 빌드에 섞인 E2E 고정 화면:**
   - 위험: 인증 없이 메모리 데이터로 화면을 그리는 `/e2e-fixtures`가 운영 이미지에 실린다.
   - 기대: `E2E_FIXTURES=1`이 아닌 빌드에는 그 라우트가 없다.
   - 시험: Task 6 `E2E_FIXTURES가 없으면 fixture.tsx를 페이지 확장자로 쓰지 않는다`.
5. **저장 실패 뒤 다시 저장:**
   - 위험: 커버 이미지를 올린 뒤 글 저장이 422로 실패한다. 사용자가 고쳐 다시 저장할 때마다 같은 파일이 또 올라가 ready 고아가 쌓인다. 반대로 다른 파일을 골랐는데 옛 id가 나간다.
   - 기대: 같은 File이면 한 번만 올린다. 다른 File이면 새로 올린다.
   - 시험: Task 3 `리소스 저장이 실패한 뒤 같은 File로 다시 저장하면 다시 올리지 않고 앞서 올린 id를 보낸다`, `다른 File을 고르면 새로 올린다`.

---

### Task 1: 공유 세션 갱신의 일시 오류와 시간 제한 (D5, Review Focus 2)

**Files:**
- Modify: `shared/nextjs/src/lib/session/refresh.ts`
- Create: `shared/nextjs/src/lib/session/refresh.test.ts`
- Modify: `templates/nextjs-admin/src/proxy.ts`, `templates/nextjs-admin/scripts/admin-proxy.test.ts`
- Modify: `templates/nextjs/src/proxy.ts`, `templates/nextjs/scripts/session-proxy.test.ts`(204행 `갱신 실패는 쿠키를 지우고 POST를 GET 로그인으로 보낸다`), `templates/nextjs/scripts/http/session-refresh.integration.test.ts`(95행 `실패한 refresh는 …`)
- Sync: 두 템플릿의 `src/lib/session/refresh{,.test}.ts` 사본과 `scripts/shared-assets.json`의 `managedFiles`

**Interfaces:**
- Produces(`@/lib/session/refresh`):
  - `export const refreshTimeoutMs = 10000`
  - `export class RefreshRejectedError extends Error { readonly status: number }`
  - `refreshSession(refreshToken: string, locale, clientIp?: string): Promise<Session>`: 시그니처는 그대로다. 백엔드 답이 400·401·403이면 `RefreshRejectedError`로 거절한다. 그 밖의 실패는 원래 오류로 거절한다. POST에 `signal: AbortSignal.timeout(refreshTimeoutMs)`를 준다.
- 두 `proxy.ts`: `catch (error)`에서 `error instanceof RefreshRejectedError`일 때만 쿠키를 지운다. web은 이때만 로그인으로 보낸다. 그 밖에는 갱신 전 응답(admin `NextResponse.next()`, web 이미 만든 `response`)을 그대로 돌려준다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `refresh.test.ts`(global `fetch` stub, env는 기존 session 시험처럼 준비)
    - `백엔드가 401이면 RefreshRejectedError로 거절한다`: `error.status === 401`
    - `503과 네트워크 오류는 RefreshRejectedError가 아니다`
    - `10초 안에 답이 없으면 요청을 끊고 일시 오류로 거절한다`: 가짜 타이머로 10000ms를 넘긴다. fetch가 받은 `signal.aborted`가 true다.
    - `같은 토큰의 동시 갱신은 요청 한 번이다`: 기존 single-flight를 고정한다.
  - admin `admin-proxy.test.ts`
    - 이름 바꿈: `갱신이 실패하면 요청과 응답에서 세션 쿠키를 지운다` → `갱신이 거절되면 요청과 응답에서 세션 쿠키를 지운다`. 401 거절을 쓴다.
    - 새 시험: `갱신이 일시 오류면 쿠키를 남기고 그대로 통과한다`. 응답에 만료 쿠키가 없고 요청 쿠키가 그대로다.
  - web `session-proxy.test.ts`
    - 이름 바꿈: `갱신 실패는 쿠키를 지우고 POST를 GET 로그인으로 보낸다` → `갱신이 거절되면 쿠키를 지우고 POST를 GET 로그인으로 보낸다`. 401 거절을 쓴다.
    - 새 시험: `갱신이 일시 오류면 로그인으로 보내지 않고 쿠키를 남긴다`
  - web 통합 시험 95행은 백엔드가 401로 거절하는 경우인지 확인하고, 아니면 401 거절로 바꾼다.
- [ ] **Step 2: 실패를 확인한다.** 원본을 `git add`하고 `pnpm sync`한다. 그 뒤 `pnpm --dir templates/nextjs-admin exec vitest run src/lib/session scripts/admin-proxy.test.ts`와 web의 같은 명령이 FAIL이다.
- [ ] **Step 3: 구현한다.** 공유 원본을 고친다. `git add` → `pnpm sync` → `pnpm fix:shared shared/nextjs/src/lib/session/refresh.ts shared/nextjs/src/lib/session/refresh.test.ts` → `pnpm sync` 순서다. 그 뒤 두 앱의 `proxy.ts`를 고친다.
- [ ] **Step 4: 확인한다.**
  - Step 2의 두 명령이 PASS다.
  - 두 템플릿 check와 루트 `pnpm check`가 PASS다.
  - 두 앱 `docs/architecture.md`의 갱신 설명에 "백엔드가 거절할 때만 쿠키를 지운다. 일시 오류는 30초 뒤 다시 갱신한다"를 넣는다.
- [ ] **Step 5: 커밋한다.** `fix(session): 일시적인 갱신 실패에 세션 쿠키를 지우지 않음`

### Task 2: BFF 출처 거절과 권한 거절 구분 (D6)

**Files:**
- Modify: `templates/nextjs-admin/src/bff/errors.ts`, `src/bff/session.ts`(108·142행), `src/bff/api.ts`(27행)
- Modify: `src/providers/auth.ts`, `src/providers/auth.test.ts`
- Modify: `src/providers/data/errors.ts`, `src/providers/data/errors.test.ts`, `toHttpError`를 부르는 `src/providers/data/index.ts`
- Modify: `messages/ko.json`, `messages/en.json`, `e2e/auth.spec.ts`, `docs/architecture.md`
- Test: `scripts/bff-session.integration.test.ts`, `scripts/bff-api.integration.test.ts`

**Interfaces:**
- Produces:
  - `export const originMismatch = () => bffError(403, "permission.denied", "Cross-origin request", { "X-Bff-Reason": "origin" })`(`src/bff/errors.ts`). 세 출처 검사 자리가 이것을 쓴다. `deniedAdmin`에는 헤더가 없다.
  - `toHttpError(status: number, body: unknown, translate: TranslateFunction, declaration: Pick<ResourceDeclaration, "relationships">, headers?: Headers): HttpError`: `status === 403`이고 `headers?.get("X-Bff-Reason") === "origin"`이면 문구는 `translate("auth.originMismatch")`다.
  - authProvider `login`: 403에 같은 헤더가 있으면 `new Error("auth.originMismatch")`다. 없으면 지금처럼 `auth.noAdminAccess`다.
- 문구(`auth.originMismatch`)
  - ko: `요청 출처가 앱 주소와 다릅니다. 서버의 APP_URL 설정을 확인하세요.`
  - en: `The request origin does not match the app address. Check the server's APP_URL setting.`

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - BFF 통합 시험: `다른 출처의 상태 변경 요청은 X-Bff-Reason: origin을 단다`(세션 POST·DELETE, `/bff/api` POST), `관리 권한 없는 로그인 403에는 X-Bff-Reason이 없다`
  - auth: `출처 거절 403은 auth.originMismatch로, 관리 권한 거절 403은 auth.noAdminAccess로 바꾼다`
  - data errors: `출처 거절 403은 auth.originMismatch 문구다`
  - `e2e/auth.spec.ts`의 `다른 출처의 상태 변경 요청은 403이다`: `response.headers()["x-bff-reason"]`가 `"origin"`이라는 단언을 더한다. E2E 수는 그대로다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers scripts/bff-session.integration.test.ts scripts/bff-api.integration.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 확인한다.** Step 2 명령, 템플릿 check, 루트 `pnpm check`가 PASS다. `pnpm --dir templates/nextjs-admin test:e2e -g "다른 출처"`가 1 passed다.
- [ ] **Step 5: 커밋한다.** `fix(nextjs-admin): BFF 출처 거절을 관리 권한 거절과 구분`

### Task 3: 저장 재시도 때 같은 파일 다시 올리지 않기 (D7, Review Focus 5)

**Files:**
- Modify: `templates/nextjs-admin/src/providers/data/index.ts`(73–89행 업로드 처리), `src/providers/data/data-provider.test.ts`, `docs/architecture.md`(D8 업로드 절)

**Interfaces:**
- Consumes: `uploadFile(file: File, options): Promise<string>`(`./upload`, 바꾸지 않는다)
- Produces: 모듈 수준 `const savedUploads = new WeakMap<File, string>()`
  - 업로드 전에 찾는다. 있으면 그 id를 쓴다.
  - `uploadFile`이 성공하면 넣는다.
  - 리소스 POST·PATCH가 성공하면 그 요청에 쓴 File을 모두 지운다.
  - 업로드가 실패하면 넣지 않는다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**(`data-provider.test.ts`, 가짜 fetch로 요청 수를 센다)
  - `리소스 저장이 실패한 뒤 같은 File로 다시 저장하면 다시 올리지 않고 앞서 올린 id를 보낸다`: 첫 `create`는 업로드 3요청과 글 POST 422, 둘째는 글 POST만이다. 본문의 `coverImage` 관계 id가 같다.
  - `다른 File을 고르면 새로 올린다`
  - `저장에 성공하면 같은 File을 다시 써도 새로 올린다`
  - `업로드가 실패한 File은 기억하지 않는다`
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run src/providers/data`가 FAIL이다.
- [ ] **Step 3: 구현한다.** `docs/architecture.md`에 남는 한계를 적는다. 폼을 버리면 ready 파일 하나가 남고 소유자 탈퇴 때 정리된다. pending은 24시간 뒤 서버가 지운다.
- [ ] **Step 4: 확인한다.** Step 2 명령, 템플릿 check, 루트 `pnpm check`가 PASS다.
- [ ] **Step 5: 커밋한다.** `fix(nextjs-admin): 저장 재시도 때 같은 파일을 다시 올리지 않음`

### Task 4: Astryx doctor 상시 검사 (D8)

**Files:**
- Modify: `templates/nextjs-admin/scripts/check/steps.ts`
- Create: `templates/nextjs-admin/scripts/check/steps.test.ts`
- Modify: `.github/workflows/ci.yml`(`nextjs-admin` 작업), `templates/nextjs-admin/docs/stack.md`(48행), `templates/nextjs-admin/AGENTS.md`(check 설명)

**Interfaces:**
- Produces: `assembleSteps(...)`는 `fast === false`일 때 `{ name: "doctor", args: ["astryx", "doctor"], key: key(/^src\/|^package\.json$|astryx/) }`를 `harness` 앞에 더한다.
- CI `nextjs-admin`: `pnpm test:e2e` 다음, 이미지 빌드 앞에 `- name: Astryx 빌드 진단`, `run: pnpm exec astryx doctor --built .`를 둔다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `steps.test.ts`: `전체 검사에만 astryx doctor 단계가 있다`. `assembleSteps({}, false, [])`에는 `doctor`의 args가 `["astryx","doctor"]`로 있고, `assembleSteps({}, true, [])`에는 없다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run scripts/check/steps.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.** 오프라인에서 `pnpm --dir templates/nextjs-admin exec astryx doctor`가 0으로 끝나는지 먼저 본다. 네트워크가 필요하면 멈추고 보고한다.
- [ ] **Step 4: 확인한다.**
  - Step 2 명령이 PASS다.
  - 템플릿 check(단계 목록에 doctor)와 루트 `pnpm check`(actionlint 포함)가 PASS다.
  - `stack.md`의 "check 단계가 아니다"를 지금 규칙으로 바꾼다.
- [ ] **Step 5: 커밋한다.** `feat(nextjs-admin): Astryx doctor를 상시 검사와 CI에 둠`

### Task 5: 생성기 공통 코드와 조합 안 사본 시험 (D9, G15)

**Files:**
- Create(공유 원본):
  - `shared/nextjs/scripts/generator/names.ts`, `names.test.ts`, `transform.ts`, `transform.test.ts`
  - `shared/nextjs/scripts/test/generator-copy.ts`, `generator-copy.test.ts`
  - `shared/nextjs/e2e/realtime.ts`: 두 템플릿에서 옮긴다
- Create(앱): `templates/nextjs/scripts/gen-feature/style.ts`, `templates/nextjs-admin/scripts/gen-resource/style.ts`
- Delete(앱): `templates/nextjs/scripts/gen-feature/{names,names.test,transform}.ts`, `templates/nextjs-admin/scripts/gen-resource/{names,names.test,transform}.ts`, 두 템플릿의 `e2e/realtime.ts`(공유 사본이 같은 경로에 다시 온다)
- Modify:
  - `templates/nextjs/scripts/gen-feature/generate.ts`, `scripts/gen-feature.ts`, `scripts/gen-feature.test.ts`
  - `templates/nextjs-admin/scripts/gen-resource/{generate,contract,contract.test}.ts`, `scripts/gen-resource.ts`, `scripts/gen-resource.test.ts`
  - `scripts/shared-assets.json`: sync가 갱신한다

**Interfaces:**
- Produces(`scripts/generator/names.ts`):
  - `GenerateError`, `Names`: 지금과 같다
  - `type GeneratorStyle = { tag: "gen:feature" | "gen:resource"; quoted: "camel" | "kebab"; reserved: readonly string[]; defaultFilename: string }`
  - `namesFor(name: string, style: GeneratorStyle, singular?: string): Names`
    - `style.reserved`를 JavaScript 예약어에 더한다.
    - 오류 문구: `reserved`가 비면 `이름의 단수형·복수형에는 JavaScript 예약어를 쓰지 않는다.`, 있으면 `이름의 단수형·복수형에는 JavaScript 예약어와 ${reserved.join("·")} 예약어를 쓰지 않는다.`다. 지금 두 문구와 같다.
  - `rename(value: string, names: Names, style: GeneratorStyle, mode: "identifier" | "text" = "text"): string`
    - `quoted: "camel"`이면 web의 따옴표 문자열 분기(지금 web names.ts 82–83행)를 쓴다.
    - `"kebab"`이면 admin처럼 문자열 이름을 kebab으로 둔다.
- Produces(`scripts/generator/transform.ts`): `directive(line: string, style: GeneratorStyle)`, `transform(source: string, names: Names, style: GeneratorStyle, filename = style.defaultFilename)`. 표시 정규식은 `` new RegExp(`${style.tag}:\\s*(.*?)(?:\\s*\\*\\/)?$`) ``다.
- 앱 style 값
  - web: `{ tag: "gen:feature", quoted: "camel", reserved: [], defaultFilename: "feature.tsx" }`
  - admin: `{ tag: "gen:resource", quoted: "kebab", reserved: ["admin", "bff", "login"], defaultFilename: "resource.tsx" }`
- Produces(`scripts/test/generator-copy.ts`):
  - `carveWorkspaceLock(lock: string, prefix: string): string`: `importers`에서 `prefix`와 그 아래, `contract/*`만 남긴다. `prefix`는 `.`로, `prefix/x`는 `x`로 바꾼다. 문서 시작 표시를 유지한다. 지금 web `gen-feature.test.ts` 72–111행의 동작이다.
  - `copyGeneratorProject(root: string, cacheName: string): Promise<{ temporary: string; project: string }>`
    - 지금 web `copyProject`의 복사·계약·`gen.config.json`·조합 잠금·설치를 한다.
    - 설치는 단독이면 `--offline`, 조합이면 레지스트리를 쓴다.
    - 앱 고유 후처리(web의 Tailwind 경로, 진입점 표시)는 각 시험에 남긴다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `names.test.ts`
    - 지금 두 앱의 `names.test.ts` 사례를 두 style로 옮긴다.
    - `admin 형식은 admin·bff·login을 거절하고 web 형식은 허용한다`
    - `따옴표 문자열 "posts"는 web에서 camel, admin에서 kebab이다`
  - `transform.test.ts`: `표시 태그는 style.tag만 읽는다`. `gen:resource` 표시는 web style에서 무시한다.
  - `generator-copy.test.ts`: `조합 workspace의 잠금은 그 앱과 계약 importer만 남기고 앱을 루트로 옮긴다`. 입력 importer는 `apps/admin`·`apps/admin/x`·`apps/web`·`contract/mock`이고, 출력은 `.`·`x`·`contract/mock`이다.
- [ ] **Step 2: 실패를 확인한다.** 원본을 `git add` → `pnpm sync`한다. 그 뒤 `pnpm --dir templates/nextjs-admin exec vitest run scripts/generator scripts/test/generator-copy.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
  - 공유 원본을 쓴다. 앱 파일을 `git rm`한다.
  - `pnpm sync` → `pnpm fix:shared <새 원본...>` → `pnpm sync`
  - 두 앱의 import를 `../generator/names`·`../generator/transform`·`./style`로 바꾼다. 두 생성기 시험이 `copyGeneratorProject`를 쓰게 한다.
- [ ] **Step 4: 확인한다.**
  - `pnpm --dir templates/nextjs test scripts/gen-feature.test.ts scripts/generator`와 `pnpm --dir templates/nextjs-admin test scripts/gen-resource.test.ts scripts/gen-resource scripts/generator`가 PASS다. 생성기 사본 시험은 `npm_execpath`가 필요하므로 `exec vitest run`으로 돌리지 않는다.
  - 두 템플릿 check, 루트 `pnpm check`가 PASS다.
  - `pnpm --dir templates/nextjs-admin test:e2e -g "역할의 권한을 빼면"`이 1 passed다(옮긴 `e2e/realtime.ts`).
- [ ] **Step 5: 커밋한다.** `refactor(nextjs): 생성기 이름·표시 변환과 사본 시험을 공유 원본으로`

### Task 6: 부품 E2E 고정 화면과 서식·끌기 E2E (D10, D11, Review Focus 4)

**Files:**
- Modify: `templates/nextjs-admin/next.config.ts`, `playwright.config.ts`(webServer env `E2E_FIXTURES: "1"`)
- Create:
  - `templates/nextjs-admin/src/app/e2e-fixtures/[[...rest]]/page.fixture.tsx`
  - `src/app/e2e-fixtures/fixture-app.tsx`
  - `scripts/next-config.test.ts`
  - `e2e/components.spec.ts`
- Modify(수 19→23): `e2e/AGENTS.md`, `README.md`, `AGENTS.md`, `docs/architecture.md`(427행), `docs/stack.md`(67행), 루트 `AGENTS.md` 48행

**Interfaces:**
- `nextConfig(phase)`: `pageExtensions: ["tsx", "ts", ...(process.env.E2E_FIXTURES === "1" ? ["fixture.tsx"] : [])]`
- `page.fixture.tsx`: `admin-entry.tsx`와 같이 클라이언트 전용으로 `FixtureApp`을 띄운다.
- `FixtureApp`: `<BrowserRouter basename="/e2e-fixtures">` 안의 `<Admin>`이다. theme·i18nProvider는 `admin-app.tsx`와 같은 것을 쓴다. authProvider는 없다. dataProvider는 파일 안의 메모리 구현이다(`getList`·`getOne`·`getMany`·`update`).
  - 리소스 `widgets` 레코드 하나: `{ id: "1", name, price, status, body }`
    - `body`: `<p>본문</p><p><span style="text-decoration: underline 100vmax">넘침</span></p>`
  - list: `<List actions={<TopToolbar><ColumnsButton /></TopToolbar>}>` + `DataTable`(name·price·status 열)
  - edit: `SimpleForm` + `RichTextInput source="body"`
  - show: `RichTextField source="body"`
  - Inspector: `AppBar`에 `InspectorButton`을 두고, M2 `src/admin/preferences/preferences.test.tsx`의 "Drawer 안 끌기" 시험과 같은 Configurable 구성을 화면에 둔다.
  - 화면 규칙(Global Constraints)과 `@/admin`만 가져오기를 지킨다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `next-config.test.ts`
    - `E2E_FIXTURES가 없으면 fixture.tsx를 페이지 확장자로 쓰지 않는다`(Review Focus 4)
    - `E2E_FIXTURES=1이면 fixture.tsx를 페이지 확장자로 쓴다`
  - `components.spec.ts`
    - `RichTextField는 운영 빌드에서도 내용을 자기 상자 안에 가둔다`: show 화면의 `section.ra-rich-text`를 본다.
      - 계산된 `contain`에 `paint`가 있다.
      - `overflow-x`·`overflow-y`는 `clip`, `isolation`은 `isolate`, `position`은 `relative`다.
      - 뷰포트 네 귀퉁이의 `document.elementFromPoint`가 section의 자손이 아니다.
    - `RichTextInput 툴바는 방향키로 초점을 옮기고 이미지 손잡이로 크기를 바꾼다`
      - 툴바 첫 버튼에 초점을 두고 `ArrowRight`를 누르면 다음 컨트롤이 `toBeFocused`다.
      - 이미지 버튼의 prompt를 `page.on("dialog")`가 `/icon.svg`로 받는다.
      - 이미지를 누른 뒤 손잡이를 `page.mouse`로 끌면 `img`의 `width`가 바뀐다. 손잡이 선택자는 Tiptap 3.35.1 Image `resize`가 그리는 실제 DOM에서 읽어 시험에 적는다.
    - `열 선택 Popover에서 끌어 열 순서를 바꾼다`
      - ColumnsButton을 연다.
      - price 항목의 끌기 손잡이를 `page.mouse.down`, 단계별 `move`, `up`으로 name 위로 옮긴다.
      - 표 머리글 순서가 price, name이다.
    - `Inspector 서랍에서 끌어 항목 순서를 바꾼다`: InspectorButton → 편집 모드 → Drawer의 항목을 같은 방식으로 끈다. 화면 순서가 바뀐다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin exec vitest run scripts/next-config.test.ts`가 FAIL이다. `pnpm --dir templates/nextjs-admin test:e2e e2e/components.spec.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 확인한다.**
  - Step 2 두 명령이 PASS다.
  - 운영 빌드 확인: `E2E_FIXTURES` 없이 `pnpm --dir templates/nextjs-admin build`한다. 출력 라우트 목록에 `/e2e-fixtures`가 없다.
  - `pnpm --dir templates/nextjs-admin test:e2e`가 23 passed다. 템플릿 check와 루트 `pnpm check`가 PASS다.
  - 시각 확인(시험 없음): 고정 화면 edit의 색 버튼 Popover를 라이트·다크에서 캡처한다. 견본 크기와 밝은 견본(gray 100, yellow 100)의 경계가 보이는지 보고에 적는다. 안 보이면 견본에 Astryx 경계 토큰을 준다.
- [ ] **Step 5: 커밋한다.** `test(nextjs-admin): 부품 E2E 고정 화면과 서식·끌기 E2E`

### Task 7: 저장 쿼리 초점과 세션 폐기·관리 권한 상실 E2E (D11, D12)

**Files:**
- Modify: `templates/nextjs-admin/e2e/posts.spec.ts`, `e2e/realtime.spec.ts`
- Modify(수 23→26): Task 6과 같은 여섯 곳

**Interfaces:**
- Consumes:
  - fixtures의 `admin(request, locale, permissions)` → `{ account, owner, userId, seed, roleId }`(`scripts/test/admin-fixture.ts`). `seed.client`는 시드 관리자의 API 클라이언트다.
  - `observeRealtime(page)`(`e2e/realtime.ts`)
  - ra 키 `ra.saved_queries.new_label`, `ra.saved_queries.new_dialog_title`, `ra.saved_queries.query_name`(ra-language-english 5.15.7과 `ra-ko.ts`)

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `posts.spec.ts`: `필터 메뉴의 쿼리 저장은 저장 대화상자의 이름 칸에 초점을 준다`
    - 목록에서 검색어를 넣는다.
    - FilterButton 메뉴에서 `ra.saved_queries.new_label` 항목을 고른다.
    - `ra.saved_queries.new_dialog_title` 대화상자의 `ra.saved_queries.query_name` 칸이 `toBeFocused`다.
  - `realtime.spec.ts`
    - `비활성화된 계정의 열린 화면은 로그인으로 간다`
      - `admin(request, "ko", ["admin:access","posts:manage"])`로 로그인하고 실시간 연결을 확인한다.
      - `seed.client.PATCH("/users/{id}")`로 `status: "deactivated"`를 보낸다.
      - `realtime.received.has("session.revoked")`이고 URL이 `/login`이다.
    - `admin:access를 빼면 열린 화면이 로그인으로 간다`
      - 같은 준비 뒤 `seed.client.PATCH("/roles/{id}")`로 `permissions: ["posts:manage"]`를 보낸다.
      - `me.updated`를 받고 URL이 `/login`이다.
      - 앱이 `/access-denied`로 가면 앱을 고치지 말고 멈춰 보고한다. 어느 쪽이 맞는지는 결정 사항이다.
- [ ] **Step 2: 실패를 확인한다.** `pnpm --dir templates/nextjs-admin test:e2e e2e/posts.spec.ts e2e/realtime.spec.ts`에서 새 세 시험이 FAIL이거나, 구현이 이미 맞으면 PASS다. 이미 PASS면 단언이 실제 동작을 잡는지 확인한다: 단언 대상을 일부러 틀리게 바꿔 FAIL을 한 번 본다.
- [ ] **Step 3: 앱이 시험과 다르면 고친다.** 저장 대화상자 초점은 `src/admin/list/filter/` 쪽 저장 대화상자에서 고친다(ra처럼 이름 칸 `autoFocus`).
- [ ] **Step 4: 확인한다.** `pnpm --dir templates/nextjs-admin test:e2e`가 26 passed다. 템플릿 check와 루트 `pnpm check`가 PASS다.
- [ ] **Step 5: 커밋한다.** `test(nextjs-admin): 저장 쿼리 초점과 세션 폐기·관리 권한 상실 E2E`

### Task 8: 적합성 흐름 보강 (D12)

**Files:**
- Modify: `contract/conformance/test/flows/realtime.test.ts`, `audit-logs.test.ts`, `permissions.test.ts`

**Interfaces:**
- Consumes: `RealtimeClient.closedByServer()`, `next(event)`(`sockets.ts`). `next`는 이미 받은 이벤트도 본다. 서버가 끊은 뒤에는 이벤트가 오지 않으므로, 끊긴 뒤 `next`가 찾으면 끊기 전에 왔다는 뜻이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `realtime.test.ts`
    - `로그아웃하면 session.revoked를 보낸 뒤 서버가 연결을 끊는다`: `DELETE /api/v1/sessions/current` → `await socket.closedByServer()` → `next("session.revoked")`가 `{ meta: { reason: "logout" } }`다.
    - `계정을 비활성화하면 account_deactivated를 보낸 뒤 서버가 연결을 끊는다`: `signInAdmin()`이 `PATCH /api/v1/users/{id}`로 `status: "deactivated"`를 보낸다.
  - `audit-logs.test.ts`: `밀리초가 0인 ISO 시각(.000Z)도 기간 필터로 받는다`
    - `filter[createdFrom]: "2000-01-01T00:00:00.000Z"`가 200이다.
    - `filter[createdTo]: "2000-01-01T00:00:00.000Z"`가 200이고 `meta.page.total`이 0이다.
  - `permissions.test.ts`: `id의 콜론을 %3A로 보내도 같은 권한을 준다`
    - 실제 요청 경로가 `/api/v1/permissions/files%3Aread`여야 한다.
    - openapi-fetch가 경로 값을 인코딩하지 않으면 support의 기반 URL과 관리자 토큰으로 `fetch`를 직접 쓴다.
    - 200이고 `data.id === "files:read"`다.
- [ ] **Step 2: 실행한다.** `pnpm conformance mock contract/conformance/test/flows/realtime.test.ts contract/conformance/test/flows/audit-logs.test.ts contract/conformance/test/flows/permissions.test.ts`. 목은 이미 맞으므로 PASS가 기대값이다. FAIL이면 목을 고친다.
- [ ] **Step 3: 백엔드 순서를 읽어 확인한다.** Docker 없이 코드만 본다. NestJS `src/modules/auth/session-events.ts`와 bridge의 `afterCommit`·recheck 순서, FastAPI `src/app/modules/auth/events.py`의 publish·끊기 순서를 본다. 끊기가 먼저인 백엔드는 publish 뒤 끊도록 고치고 그 백엔드의 단위 시험을 더한다(`pnpm --dir templates/nestjs test`, FastAPI는 해당 모듈 pytest가 Docker 없이 돌 때만 로컬에서 돌리고 아니면 CI).
- [ ] **Step 4: 확인한다.**
  - `pnpm conformance mock`이 전부 PASS다. 루트 `pnpm check`가 PASS다.
  - FastAPI·NestJS 결과는 PR CI `conformance-fastapi`·`conformance-nestjs`에서 본다(Task 14).
- [ ] **Step 5: 커밋한다.** `test(conformance): 세션 폐기 순서·.000Z 기간·인코딩한 권한 id 흐름`. 백엔드를 고쳤으면 `fix(nestjs)`·`fix(fastapi)` 커밋을 따로 둔다.

### Task 9: `pnpm admin-e2e` 실행기와 CI (D1, D2)

**Files:**
- 역패치(D1): `package.json`, `scripts/src/web-e2e/{cli,config,plan,smoke}.ts`, `scripts/src/web-e2e/README.md`, `scripts/compose/nextjs-admin-e2e-fastapi.yaml`, `scripts/compose/nextjs-admin-e2e-nestjs.yaml`, `scripts/test/web-e2e/{admin,smoke,stack}.test.ts`
- 손으로 옮김: `scripts/test/web-e2e/nestjs.test.ts`, `.github/workflows/ci.yml`(작업 `nextjs-admin-e2e-fastapi`·`nextjs-admin-e2e-nestjs`), 루트 `AGENTS.md`(명령 행·규칙 줄), `docs/harness/standard.md`(실행기 문단)

**Interfaces:**
- Produces(되살린 값, D2):
  - `type App = "web" | "admin"`
  - `STACKS.admin = { composeFiles: { fastapi: "scripts/compose/nextjs-admin-e2e-fastapi.yaml", nestjs: "scripts/compose/nextjs-admin-e2e-nestjs.yaml" }, runIdVariable: "ADMIN_E2E_RUN_ID", urls: { web: "http://localhost:3101", api: "http://127.0.0.1:18101", s3: "http://127.0.0.1:28434", mail: "http://127.0.0.1:28126", oauth: undefined } }`
  - `ADMIN_SEED`
  - `appCommand`: admin은 `templates/nextjs-admin`의 `test:e2e`
  - admin `appEnv`: `E2E_SEED_ADMIN_EMAIL`·`E2E_SEED_ADMIN_PASSWORD`, `E2E_OAUTH_URL` 없음
  - `package.json`: `"admin-e2e": "tsx scripts/src/web-e2e/cli.ts admin"`
- 새 admin 템플릿의 `e2e/targets`가 받는 키(`APP_URL`, `API_BASE_URL`, `NEXT_PUBLIC_REALTIME_URL`, `E2E_MAILPIT_URL`, `E2E_RECENT_LOGIN_SECONDS`, `E2E_SEED_ADMIN_*`)와 되살린 `appEnv`가 같아야 한다.

- [ ] **Step 1: 역패치한다.** `git diff bb723db bb723db^ -- package.json scripts/src/web-e2e scripts/compose scripts/test/web-e2e/admin.test.ts scripts/test/web-e2e/smoke.test.ts scripts/test/web-e2e/stack.test.ts | git apply --3way`. `nestjs.test.ts`와 `ci.yml`은 `git show bb723db -- <파일>`의 admin hunk를 보고 옮긴다.
- [ ] **Step 2: 새 템플릿에 맞춘다.**
  - README·AGENTS의 E2E 수: 18 → 26
  - `nestjs.test.ts`
    - `it.each(["web", "admin"])`
    - 작업 이름 `{ web: "nextjs-e2e-nestjs", admin: "nextjs-admin-e2e-nestjs" }`
    - 실행 ID 변수 `{ web: "WEB_E2E_RUN_ID", admin: "ADMIN_E2E_RUN_ID" }`
    - 작업 수 19 → 21
  - 새 시험(`admin.test.ts`): `admin 계획의 앱 명령은 templates/nextjs-admin의 test:e2e이고 시드 두 변수를 준다`
- [ ] **Step 3: 확인한다.**
  - `pnpm --filter @ai-template/scripts test`가 PASS다. 되살린 `web과 프로젝트·이미지·실행 환경·포트를 공유하지 않는다`, `독립 compose를 검증하고 OAuth 서비스 없이 모든 설정을 명시한다`를 포함한다.
  - `pnpm admin-e2e fastapi --print --run-id m3-print`와 `pnpm admin-e2e nestjs --print --run-id m3-print`는 Docker 없이 0이다. 출력의 프로젝트는 `ai-template-admin-e2e-m3-print`·`ai-template-admin-nestjs-e2e-m3-print`, 이미지는 `ai-template-admin-e2e-<backend>:m3-print`다.
  - `pnpm web-e2e fastapi --print --run-id m3-print` 출력은 이 Task 전과 같다(`git stash` 전후 비교).
  - 루트 `pnpm check`(actionlint, agents-md 포함)가 PASS다.
- [ ] **Step 4: 문서를 맞춘다.**
  - 루트 `AGENTS.md` 명령 표에 `pnpm admin-e2e <fastapi\|nestjs>` 행을 둔다. 내용: 전용 스택과 admin(3101)에서 같은 E2E 26개, 스택·볼륨·`ai-template-admin-e2e-<백엔드>:<ID>` 정리, 옵션은 실행기 문서를 따른다.
  - 규칙 목록에 `bb723db^`의 admin-e2e 규칙 줄을 지금 표현으로 둔다.
  - `docs/harness/standard.md`의 실행기 문단에 admin 포트·OAuth 없음·시드 두 변수를 둔다.
- [ ] **Step 5: 커밋한다.** `feat(admin-e2e): FastAPI·NestJS 전용 스택에서 admin E2E 실행`

### Task 10: 프론트 공통 의존성과 allowBuilds 검사 (D1, D3)

**Files:**
- 역패치: `scripts/src/verify-templates/{cli,dependencies}.ts`, `scripts/test/verify-templates/{dependencies,backend-dependencies}.test.ts`
- Modify: `scripts/src/verify-templates/dependencies.ts`(allowBuilds 규칙), `create/src/workspace.ts`(52–54행 프론트 비교, `mergeLegacyWorkspace`), `create/test/workspace.test.ts`, 루트 `AGENTS.md`(조합 규칙 문장), `create/README.md`(workspace 문장), `docs/harness/standard.md`(7번)

**Interfaces:**
- Produces:
  - `verifyFrontendDependencies(repoRoot: string): string[]`
    - 공통 의존성 비교는 `bb723db^`와 같다.
    - workspace는 `minimumReleaseAge`·`overrides`가 같아야 한다.
    - `allowBuilds`는 두 쪽에 다 있는 키의 값만 비교한다. 문구: `allowBuilds.<키>: nextjs=<값>, nextjs-admin=<값> — 같은 키의 빌드 허용 값을 맞춘다`
  - `verifyBackendDependencies`의 이름 목록: `["nestjs", "nextjs", "nextjs-admin"]`
  - `create/src/workspace.ts`: 프론트끼리도 `minimumReleaseAge`·`overrides`만 같음을 요구한다. `allowBuilds`는 API 합치기(58–63행)와 같은 합집합·충돌 거절이다. `mergeLegacyWorkspace`도 같다.

- [ ] **Step 1: 역패치한다.** `git diff bb723db bb723db^ -- scripts/src/verify-templates scripts/test/verify-templates | git apply --3way`
- [ ] **Step 2: 실패하는 테스트를 쓴다.**
  - verify-templates
    - `allowBuilds는 한 프론트에만 있는 키를 허용하고 같은 키의 값이 다르면 거절한다`
    - 되살린 `두 프론트의 공통 의존성 버전이 같으면 통과한다`
    - 실제 저장소: `verifyFrontendDependencies(repoRoot)`가 `[]`다.
  - create: `두 프론트 workspace의 allowBuilds를 합치고 같은 키가 다르면 거절한다`. 두 병합 함수 모두 본다. 결과에 `@astryxdesign/core: false`와 web 키가 함께 있다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm --filter @ai-template/scripts test`와 `pnpm --filter @ai-template/create exec vitest run test/workspace.test.ts`가 FAIL이다.
- [ ] **Step 4: 구현하고 확인한다.** Step 3의 두 명령과 루트 `pnpm check`가 PASS다. 문서 세 곳의 "allowBuilds가 같아야 한다"를 "같은 키의 값이 같아야 한다(합집합)"로 바꾼다.
- [ ] **Step 5: 커밋한다.** `feat(templates): web·admin 공통 의존성 검사와 allowBuilds 합집합`

### Task 11: create CLI의 admin 단독·조합 (D1, D3, D13, Review Focus 1)

**Files:**
- 역패치:
  - `create/src/{arguments,asset-edits,combo-variables,frontend-config,frontends}.ts`
  - `create/assets/combo/apps/admin/Dockerfile`, `apps/admin/Dockerfile.dockerignore`, `apps/api/Dockerfile.nestjs.dockerignore`
  - `create/assets/combo/scripts/{frontend-e2e,frontend-runners.test}.mjs`, `create/assets/combo/.github/workflows/ci.yml`, `create/assets/combo/{AGENTS,README}.md`
  - `create/test/`의 `admin-combo`, `arguments`, `asset-edits`, `backends`, `combo`, `dockerignore`, `expo-smoke`, `fastapi-byte-control`, `frontend-config`, `helpers`, `mobile-generation`, `mobile-policy`, `nestjs-api-isolation`, `nestjs-combo`, `nestjs-fixture`, `nestjs-lock-phases`, `real-templates`, `settings-optional`, `standalone-bootstrap`, `standalone`
  - `create/README.md`, 루트 `README.md`
- 넣지 않음: `create/test/workflows.test.ts`(Task 13), 잠금 사본, 골든(D1)
- Create: `create/test/fixtures/nextjs-admin/pnpm-lock.yaml`: `templates/nextjs-admin/pnpm-lock.yaml`의 바이트 그대로
- 손으로 옮김: `.betterleaks.toml`(잠금 사본 경로 `nextjs(?:-admin)?`. betterleaks가 그 사본에서 걸릴 때만), 루트 `AGENTS.md`(`pnpm new` 두 행, 이름 규칙 두 줄의 `admin`, 조합 gen 순서 `web → admin`)
- 골든: `create/test/fixtures/fastapi-output-golden.json`은 시험의 `-u`로 다시 만든다

**Interfaces:**
- Produces:
  - `Template = Backend | "nextjs" | "nextjs-admin" | "expo"`
  - `Frontend = "web" | "admin" | "mobile"`
  - `frontendTemplate("admin") === "nextjs-admin"`
  - 사용법 두 줄: `--template <fastapi|nestjs|nextjs|nextjs-admin|expo>`, `--api <fastapi|nestjs> [--web] [--admin] [--mobile]`
  - 조합 예약 이름: `api`·`web`·`admin`·`mobile`
  - 조합 admin 앱: `apps/admin`, 포트 3001, E2E 3101, 이미지 probe 3201, healthcheck는 200 또는 303, test:e2e 순서 api → admin → web, gen 순서 web → admin → mobile
  - `frontendEnvironment("admin", source)`: `E2E_SEED_ADMIN_EMAIL`·`E2E_SEED_ADMIN_PASSWORD`를 요구한다. `E2E_OAUTH_URL`은 요구하지 않는다.

- [ ] **Step 1: 역패치한다.** `git diff bb723db bb723db^ -- create/src create/assets create/README.md README.md <위 create/test 파일들> | git apply --3way`. 잠금 사본을 복사한다.
- [ ] **Step 2: 새 템플릿에 맞춘다.**
  - `admin-combo.test.ts`의 `it.each(["minimumReleaseAge","allowBuilds","overrides"])`: allowBuilds 사례를 "같은 키의 값이 다르다"로 바꾼다(D3). 키만 다른 경우는 `admin 조합은 web과 다른 allowBuilds 키를 합친다`로 둔다.
  - 옛 템플릿 파일 이름을 가정한 단언(예: 옛 `.claude/hooks/*.mjs`, shadcn skill, 옛 메시지 구조)은 새 템플릿의 추적 파일로 고친다. 판단이 갈리는 단언은 보고에 적는다.
  - README·create README의 옛 admin 설명("ko/en·실시간 접근 확인" 등)은 지금 템플릿 설명(react-admin 1:1 화면층, Astryx)으로 바꾼다.
- [ ] **Step 3: 골든을 다시 만든다.**
  - `pnpm --filter @ai-template/create exec vitest run test/fastapi-byte-control.test.ts -u`
  - diff에서 `"web"` 키의 목록은 바이트가 그대로여야 한다. `"admin"`·`"web+admin"` 키만 새로 생겨야 한다.
- [ ] **Step 4: 확인한다.**
  - `pnpm --filter @ai-template/create test`가 PASS다. `실제 세 원본 잠금을 그대로 병합하고 도구 문서 원문·모든 원본 레코드를 보존한다`(Review Focus 1)를 포함한다. 병합 충돌이 나면 오류의 키를 보고하고 멈춘다(잠금 해석 정렬은 결정 사항).
  - 생성 smoke(Docker 없음, 레지스트리 필요): OS 임시 폴더에서 아래 셋을 실행하고 각각 0인지 본다. 끝나면 지운다.
    - `pnpm new "$TMP/aitpl-m3-admin" --template nextjs-admin --no-git`
    - `pnpm new "$TMP/aitpl-m3-combo" --api fastapi --web --admin --no-git`
    - `pnpm new "$TMP/aitpl-m3-nest-admin" --api nestjs --admin --no-git`
  - 루트 `pnpm check`가 PASS다.
- [ ] **Step 5: 커밋한다.** `feat(create): nextjs-admin 단독과 조합 --admin 되살리기`

### Task 12: 조합 betterleaks의 조건부 예외 (D4, Review Focus 3)

**Files:**
- Modify: `create/src/harness.ts`(`mergeBetterleaks`, 126–145행), `create/test/harness.test.ts`

**Interfaces:**
- Produces: `mergeBetterleaks(apps: Record<string, string>): string`
  - 첫 allowlist는 지금처럼 조건 없는 `paths`의 합집합이다. 단 `condition`·`targetRules`·`regexTarget`·`regexes` 가운데 하나라도 있는 allowlist의 경로는 넣지 않는다.
  - 그런 allowlist는 원래 키(`description`·`condition`·`targetRules`·`regexTarget`·`regexes`)를 그대로 두고, `paths`만 지금의 경로 변환으로 바꿔 따로 낸다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `조건부 allowlist는 경로만 앱 아래로 옮기고 조건·정규식을 유지한다`: admin 입력 `^messages/en\.json$` → `^apps/admin/(?:messages/en\.json$)`이다. `regexes`가 원문과 같다.
  - `실제 admin 설정의 비밀번호 레이블 예외는 조건 없는 경로 목록에 들어가지 않는다`: `templates/nextjs-admin/.betterleaks.toml`을 읽어 합친 결과의 첫 allowlist `paths`에 `messages/en` 경로가 없다.
  - `조건 없는 경로 목록은 지금처럼 하나로 합친다`: web·admin 실제 설정
- [ ] **Step 2: 실패를 확인한다.** `pnpm --filter @ai-template/create exec vitest run test/harness.test.ts`가 FAIL이다.
- [ ] **Step 3: 구현한다.**
- [ ] **Step 4: 확인한다.**
  - Step 2 명령과 `pnpm --filter @ai-template/create test`, 루트 `pnpm check`가 PASS다.
  - 골든이 바뀌었으면 Task 11 Step 3처럼 다시 만들고 `.betterleaks.toml` 항목만 바뀌었는지 본다.
- [ ] **Step 5: 커밋한다.** `fix(create): 조합 betterleaks에 조건부 예외를 그대로 옮김`

### Task 13: create CI의 admin 경로 (D13)

**Files:**
- Modify: `.github/workflows/ci.yml`(`create-combo`, `create-combo-nestjs`, `create-standalone`)
- 역패치: `create/test/workflows.test.ts`
- Modify: `docs/harness/standard.md`(CI 문단과 필수 작업 수)

**Interfaces:**
- `bb723db`의 ci.yml hunk를 지금 작업에 옮긴다.
  - `create-combo`
    - 생성: `pnpm new "$RUNNER_TEMP/aitpl-combo" --api fastapi --web --admin --name ci-combo`
    - web만(`ci-combo-web-only`)·admin만(`ci-combo-admin-only`) 생성 뒤 `node --test scripts/*.test.mjs .claude/hooks/*.test.mjs`와 `pnpm exec turbo run check --dry=json`
    - `pnpm --filter admin exec playwright install-deps chromium`
    - `docker build --tag ci-combo-admin:ci -f apps/admin/Dockerfile .`
    - 컨테이너 확인: 이름 `aitpl-combo-admin-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}`, `127.0.0.1:3201:3001`, `curl --location`이 최종 200, 기존 이름이면 거절, trap 정리, 실패 때만 로그
  - `create-combo-nestjs`
    - `ADMIN_IMAGE`·`ADMIN_CONTAINER` env
    - `--web --admin` 생성, web만·admin만 생성과 Node·Turbo 확인
    - admin 이미지·컨테이너(3201→3001), `pnpm --filter admin build`
    - 정리 목록에 admin 이미지·컨테이너
  - `create-standalone`: `pnpm new "$RUNNER_TEMP/aitpl-admin" --template nextjs-admin --name ci-admin` → `pnpm install --frozen-lockfile` → `pnpm setup` → `pnpm exec playwright install-deps chromium` → `pnpm check`

- [ ] **Step 1: 시험을 되살린다.** `git diff bb723db bb723db^ -- create/test/workflows.test.ts | git apply --3way`. `pnpm --filter @ai-template/create exec vitest run test/workflows.test.ts`가 FAIL이다(ci.yml에 admin 단계가 없다).
- [ ] **Step 2: ci.yml을 고친다.**
- [ ] **Step 3: 확인한다.**
  - Step 1 명령이 PASS다.
  - `pnpm --filter @ai-template/scripts test`(작업 수 21)와 루트 `pnpm check`(actionlint)가 PASS다.
  - `docs/harness/standard.md`의 create-standalone·create-combo 설명에 admin을 넣는다. 필수 작업 수를 21로 맞춘다.
- [ ] **Step 4: 커밋한다.** `ci: admin 단독·조합 생성 작업 되살리기`

### Task 14: 문서 정리와 마감 검증

**Files:**
- Modify:
  - `templates/nextjs-admin/README.md`: 백엔드 E2E는 루트 `pnpm admin-e2e`, 생성은 `pnpm new --template nextjs-admin`·`--admin`
  - `templates/nextjs-admin/docs/recipes/add-resource.md`: 조합에서는 `pnpm --filter admin gen:resource <이름>`이고 계약은 루트 `contract/`에 있다는 한 줄
  - 루트 `AGENTS.md`의 구조 표(`create/`·`create/assets/combo/` 설명에 admin)
  - `README.md`·`create/README.md` 남은 줄
- Read only: `.superpowers/sdd/2026-11-28-admin-m1-skeleton/progress.md`, `.superpowers/sdd/2026-11-28-admin-m2-components/{progress,carry}.md`

- [ ] **Step 1: 남은 M3 표기를 찾는다.** `git grep -n "M3" -- templates/nextjs-admin docs/harness AGENTS.md README.md create scripts`에서 이번 계획이 끝낸 항목을 가리키는 줄을 지금 상태로 바꾼다. `git grep -n "E2E 19\|19개" -- templates/nextjs-admin AGENTS.md`가 비어야 한다.
- [ ] **Step 2: 배정표를 대조한다.** 위 "미룬 항목 배정"의 각 행이 커밋 하나 이상이나 "닫음" 근거를 가리키는지 확인한다. 빠진 행은 보고한다.
- [ ] **Step 3: 전체 확인을 한다.**
  - 루트 `pnpm check`
  - `pnpm --dir templates/nextjs check`, `pnpm --dir templates/nextjs-admin check`
  - `pnpm --filter @ai-template/scripts test`, `pnpm --filter @ai-template/create test`
  - `pnpm conformance mock`
  - `pnpm --dir templates/nextjs-admin test:e2e`(26 passed)
  - `pnpm --dir templates/nextjs test:e2e`: 3100이 다른 컨테이너에 잡혀 있으면 실행하지 않는다. 그 사실을 보고하고 PR CI로 넘긴다.
- [ ] **Step 4: 커밋한다.** `docs: admin 연결 문서 정리`
- [ ] **Step 5: PR CI에서 확인할 목록을 보고에 남긴다.** push와 PR은 사용자 승인 뒤 컨트롤러가 한다.

  | 작업 | 확인 |
  | --- | --- |
  | `nextjs` | web E2E 20개, 실시간 backoff(`381a537`) |
  | `nextjs-admin` | check(doctor), E2E 26개, `astryx doctor --built .`, 이미지 |
  | `nextjs-admin-e2e-fastapi`·`nextjs-admin-e2e-nestjs` | E2E 26개(세션 폐기·권한 상실·`.000Z`·AppBar 새로고침 충돌), 정리 단계 |
  | `conformance-fastapi`·`conformance-nestjs` | Task 8 흐름 |
  | `create-combo`·`create-combo-nestjs`·`create-standalone` | admin 경로, 조합 안 admin check(생성기 사본 시험), 이미지·컨테이너 |
  | `check`, `create-expo` | 바뀌지 않음 |
