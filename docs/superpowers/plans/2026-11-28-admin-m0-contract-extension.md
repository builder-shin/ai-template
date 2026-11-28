# admin M0: 계약 확장 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** admin 화면에 필요한 API 다섯 가지를 계약에 더하고, 목·FastAPI·NestJS가 같은 동작으로 구현한다. 다섯 가지는 `files:read` 권한, `GET /files`, `GET /permissions/{id}`, `POST /users`·`DELETE /users/{id}`, 참조 목록의 `filter[id]`다.

**Architecture:** 계약(TypeSpec)이 원본이고 목이 참조 구현이다. Task 1~5는 기능마다 계약·목·적합성 흐름을 함께 고친다. 각 Task는 `pnpm conformance mock`이 통과하면 끝난다. Task 6~8은 FastAPI, Task 9~11은 NestJS가 같은 흐름을 통과하도록 구현한다. 마지막 Task 12에서 문서와 전체 검사를 맞춘다.

**Tech Stack:** TypeSpec → OpenAPI 3.1. 목은 Hono와 TypeScript. FastAPI는 Pydantic v2와 SQLAlchemy. NestJS는 zod와 Prisma. 적합성 흐름은 vitest와 openapi-fetch로 돈다.

**Spec:** `docs/superpowers/specs/2026-11-28-nextjs-admin-astryx-design.md` §6.4(계약 확장), §7.4(dataProvider 표)

## Global Constraints

- 계약은 `contract/typespec/src/`만 고친다. `contract/openapi.yaml`과 `**/generated/**`는 손대지 않고 `pnpm gen`으로 만든다.
- 계약을 바꾼 Task는 아래 명령을 이 순서로 돌린 뒤 `pnpm check`를 통과시킨다(`docs/conventions/web-contract.md`).
  1. `pnpm gen`
  2. `pnpm --dir templates/nextjs exec tsx ../../scripts/src/sync/gen-nextjs.mjs`
  3. `pnpm sync`

  web·expo의 계약 사본과 생성 타입도 같은 커밋에 들어간다.
- 목에 리소스나 operation을 더하면 `contract/conformance/test/flows/`에 흐름을 더한다. 흐름은 병렬로 돌고 DB를 초기화하지 않는다. 그래서 테스트마다 자기 계정(`newUser`, `userWith`)과 고유한 이름·이메일을 쓰고, 시드 admin의 상태는 바꾸지 않는다.
- 새 스키마 이름은 리소스 이름으로 시작한다. 예: `PermissionDocument`, `FileCollectionDocument`, `UserCreateDocument`(`contract/api-style/rules/schema-naming.js`).
- 목의 필터 파서 순서는 계약의 필터 순서와 같아야 한다(`contract/mock/src/jsonapi/router.ts`). `filter[id]`는 각 목록에서 **맨 뒤**에 둔다.
- Docker가 필요한 확인은 PR CI에서만 한다. FastAPI pytest, NestJS integration, `pnpm conformance fastapi|nestjs`가 여기에 든다. 로컬에서는 개발 compose 프로젝트 `fastapi`·`joon`·`nestjs`와 그 볼륨을 쓰거나 내리지 않는다.
- 로컬에서 도는 백엔드 검사:
  - FastAPI: `uv run poe gen`, `uv run poe check --fast`
  - NestJS: `pnpm --dir templates/nestjs gen`, `pnpm --dir templates/nestjs check --fast`(unit만)
  - 두 백엔드 모두 `pnpm spec-compare contract/openapi.yaml <백엔드>/openapi.json`
- 커밋 메시지는 Conventional Commits를 따른다. type·scope는 영어, 요약·본문은 한국어다. AI를 언급하는 trailer는 붙이지 않는다. 작성자는 `builder-shin <root.jwshin@gmail.com>`이다.
- `.env`는 읽지 않는다.
- 각 Task의 막는 순서와 오류 문구는 같은 리소스의 기존 operation을 따른다. 예: `PATCH /users/{id}`의 403·409 문구.

## 결정 (설계 §6.4가 계획에 맡긴 것)

| # | 항목 | 결정 |
| --- | --- | --- |
| D1 | 권한 코드 | `files:read`. 그룹 `files`, 설명 `Read every user's files.` admin 역할은 계산으로 자동으로 갖고 member는 갖지 않는다. 기존 DB에 마이그레이션은 필요 없다(역할은 코드를 문자열로 저장한다) |
| D2 | `files:read`의 범위 | 남의 파일도 `GET /files`(목록)와 `GET /files/{id}`(ready면 `meta.downloadUrl` 포함)로 읽는다. PATCH·DELETE는 지금처럼 소유자만 한다. 남의 파일이면 403 `permission.denied`다 |
| D3 | `GET /files` | `x-permission files:read`. 정렬은 `createdAt`·`filename`·`size`, 기본 `-createdAt`. 필터 순서는 `q`(파일 이름 부분 일치, 대소문자 무시), `status`(FileStatus), `owner`(uuid), `id`. `fields[files]`를 받고 include는 없다. 목록에는 소유자가 `GET /files/{id}`로 200을 받는 파일만 들어간다(NestJS의 detached 파일은 빠진다). ready 파일은 행마다 `meta.downloadUrl`을 준다 |
| D4 | `GET /permissions/{id}` | `x-permission roles:read`. 경로 값은 uuid가 아닌 문자열이다. 등록되지 않은 코드면 404 `resource.not_found`. 응답은 `PermissionDocument`, `fields[permissions]`를 받는다 |
| D5 | `filter[id]` | 대상 목록은 `users`, `roles`, `posts`, `files`, `permissions`다. 값은 쉼표로 나눈 ID 1~100개를 한 번만 보낸다. 항목은 uuid이고 permissions만 빈 문자열이 아닌 코드다. uuid는 기존 `filter[role]`과 같은 규칙(Python `uuid.UUID`)으로 읽는다. 중복은 없앤다. 빈 항목, 101개 이상, 형식이 틀린 항목은 400 `jsonapi.invalid_query`, `source.parameter: "filter[id]"`다. 목과 FastAPI의 detail은 `Input should be a comma-separated list of 1 to 100 ids`다. 다른 필터와는 AND로 묶인다. 결과는 평소처럼 정렬·페이지된다. 없거나 볼 수 없는 ID는 결과에서 빠질 뿐 오류가 아니다 |
| D6 | `POST /users` | `x-permission users:manage`. attributes는 `email`(필수, email 형식, trim·소문자로 정규화), `password`(8~128), `name?`(1~100), `locale?`(없으면 가입과 같이 `Accept-Language`로 정한다). relationships `roles?`가 없으면 `member`, 빈 배열이면 역할 없음. 만든 계정은 `active`이고 `emailVerifiedAt`이 지금이다. 인증 메일은 보내지 않는다. 막는 순서: 문서 검증 400/422 → 없는 역할 404(pointer는 `PATCH /users/{id}`와 같다) → 내 권한을 넘는 역할 403 → 이미 쓰는 이메일 422 `validation.already_taken`(pointer `/data/attributes/email`). 201 `UserDocument`와 `Location`. 감사 로그 `user.created`(actor는 관리자, target은 users/새 id) |
| D7 | `DELETE /users/{id}` | `x-permission users:manage`. 막는 순서: 없는 사용자 404 → 이미 탈퇴 409 `resource.conflict` → 자기 자신 403(본인은 `DELETE /me`) → 나보다 권한이 큰 사용자 403 → 마지막 활성 admin 422 `role.last_admin_protected` → `DELETE /me`와 같은 익명화와 세션 폐기(최근 로그인 검사는 없다) → 감사 로그 `user.deleted`(actor는 관리자) → 204 |
| D8 | 감사 행위 | `AuditLogAction`에 `user.created`를 더한다 |

## Review Focus

1. **`filter[id]`와 페이지:** ID가 페이지 크기보다 많으면 `page[size]`만큼만 오고 `meta.page.total`은 전체 수다. admin의 getMany는 `page[size]`를 ID 수에 맞춰 보낸다(M1). 테스트: Task 2 흐름 `filter[id]도 페이지를 따른다`.
2. **`filter[id]`로 볼 수 없는 행이 새면 안 된다:** 남의 초안 글 ID를 `filter[id]`로 물어도 비어 있어야 한다. 테스트: Task 2 흐름 `filter[id]는 볼 수 없는 글을 드러내지 않는다`.
3. **페이지 링크가 `filter[id]`를 지킨다:** `links.next`를 따라가도 같은 ID 집합의 다음 페이지가 나온다. 쉼표는 `%2C`로 인코딩된다. 테스트: Task 2 흐름 `filter[id]도 페이지를 따른다` 안에서 확인한다.
4. **관리자 삭제도 아바타를 지운다:** `DELETE /users/{id}` 뒤에 그 사용자의 아바타 파일은 404다(`DELETE /me`와 같다). 테스트: Task 5 흐름 `관리자가 사용자를 지우면 익명화되고 세션과 아바타가 사라진다`.
5. **이메일 대소문자·공백:** `" Foo@X.test "`로 만든 계정은 `foo@x.test`로 저장된다. 대소문자만 다른 이메일은 중복이다. 테스트: Task 4 흐름 `이메일은 정규화하고 대소문자만 다른 이메일은 중복이다`.

---

### Task 0: 브랜치 준비

- [ ] **Step 1:** 작업 트리에 스테이징된 `nextjs-admin` 제거 변경과 설계 문서의 처리 방법은 사용자가 정한다(커밋할지, 어느 브랜치에 둘지). 정해진 뒤 `feat/admin-contract-extension` 브랜치를 만든다. 그다음 `git var GIT_AUTHOR_IDENT`와 `git var GIT_COMMITTER_IDENT`가 `builder-shin <root.jwshin@gmail.com>`인지 확인한다.

### Task 1: `files:read` 권한과 `GET /permissions/{id}` (계약·목·흐름)

**Files:**
- Modify: `contract/typespec/src/resources/roles.tsp`. `PermissionCode`에 `"files:read"`를 더하고, `model PermissionDocument is JsonApi.Document<PermissionResource>`와 `Permissions.get`을 더한다.
- Modify: `contract/mock/src/core/permissions.ts`(`DECLARED`), `contract/mock/src/modules/roles/routes.ts`(`Permissions_get`)
- Test: `contract/mock/test/roles.test.ts`, `contract/conformance/test/flows/permissions.test.ts`

**Interfaces:**
- Produces:
  - 계약 operation `Permissions_get`: `GET /api/v1/permissions/{id}`, `id: string`, `fields[permissions]?`, 응답 `JsonApi.Ok<PermissionDocument> | AuthErrors | NotFound | CommonErrors`, `x-permission roles:read`
  - 권한 코드 `files:read`
  - 목의 `permissionResource(code)`를 단건에도 그대로 쓴다

- [ ] **Step 1: 계약을 고친다.** `Permissions.get`은 `@get @route("{id}") @extension("x-permission","roles:read") get(@path id: string, @query("fields[permissions]") fieldsPermissions?: string)` 꼴이다. 그다음 Global Constraints의 생성 3단계를 돌린다.
- [ ] **Step 2: 실패하는 흐름을 쓴다.** `permissions.test.ts`의 `CODES`에서 `"audit-logs:read"` 다음에 `"files:read"`를 넣는다. 테스트를 하나 더한다.

```ts
it("권한 하나를 코드로 조회하고, 없는 코드는 404다", async () => {
  const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
  const one = await manager.api.GET("/api/v1/permissions/{id}", { params: { path: { id: "files:read" } } });
  expect(one.response.status).toBe(200);
  expect(one.data?.data).toMatchObject({ type: "permissions", id: "files:read", attributes: { group: "files" } });
  const missing = await manager.api.GET("/api/v1/permissions/{id}", { params: { path: { id: "nope:none" } } });
  expect(missing.response.status).toBe(404);
  expect(codes(missing.error)).toEqual(["resource.not_found"]);
  const denied = await user.api.GET("/api/v1/permissions/{id}", { params: { path: { id: "files:read" } } });
  expect(denied.response.status).toBe(403);
});
```

- [ ] **Step 3: 실패를 확인한다.** `pnpm conformance mock permissions.test.ts`를 돌리면 목이 `DECLARED` 타입 오류나 404로 실패한다.
- [ ] **Step 4: 목을 구현한다.** `DECLARED`에 `"files:read": { description: "Read every user's files.", group: "files" }`를 더하고 `Permissions_get` 라우트를 더한다. 없는 코드는 `ApiError(404, "resource.not_found", …)`로 막고, 문구는 다른 리소스의 not found와 같은 꼴로 쓴다. `contract/mock/test/roles.test.ts`에 같은 두 경우를 확인하는 단위 테스트 `GET /permissions/{id}는 코드로 찾고 없으면 404다`를 더한다. 같은 파일에서 권한 목록을 나열하는 기대값에도 `files:read`를 더한다.
- [ ] **Step 5: 통과를 확인한다.** `pnpm --filter @ai-template/mock test`, `pnpm conformance mock`, `pnpm check`가 모두 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(contract): files:read 권한과 권한 단건 조회 추가`다.

### Task 2: 참조 목록의 `filter[id]` (계약·목·흐름·규약 문서)

**Files:**
- Modify: `contract/typespec/src/resources/{users,roles,posts}.tsp`. 각 목록의 맨 뒤에 `@query("filter[id]") filterId?: string`을 더한다. `roles.tsp`의 `Permissions.list`에도 더한다.
- Modify: `contract/mock/src/jsonapi/filters.ts`(새 파서 `idListFilter`). `contract/mock/src/modules/{users,roles,posts}/routes.ts`의 필터 맵 끝에 `id`를 넣고, 각 서비스의 목록 함수에서 거른다. `permissionRoutes`에도 `id`를 더한다.
- Modify: `docs/conventions/jsonapi.md`의 쿼리 파라미터 절에 D5 규칙을 한 문단으로 적는다.
- Test: `contract/mock/test/filters.test.ts`, 새 흐름 `contract/conformance/test/flows/ids.test.ts`

**Interfaces:**
- Produces:
  - 목 `idListFilter(kind: "uuid" | "code")`. 값 타입은 `readonly string[]`이고, 반환 꼴(`{value}|{problem}`)은 `uuidFilter`와 같다.
  - 각 목 목록 함수의 필터 객체에 `id?: readonly string[]`가 생긴다.
  - detail 문구 상수 `ID_LIST_PROBLEM = "Input should be a comma-separated list of 1 to 100 ids"`. FastAPI Task 6이 같은 문구를 쓴다.

- [ ] **Step 1: 계약을 고치고 생성 3단계를 돌린다.**
- [ ] **Step 2: 실패하는 단위 테스트를 쓴다.** `filters.test.ts`에 둘을 더한다.
  - `idListFilter는 쉼표로 나눈 uuid를 중복 없이 받는다`: `${a},${b},${a}`는 `{ value: [a, b] }`다.
  - `idListFilter는 빈 항목·101개·uuid가 아닌 항목을 같은 문구로 거절한다`: `a,,b`, uuid 101개, `a,nope`가 모두 `{ problem: ID_LIST_PROBLEM }`이다. `code` 종류는 `posts:manage,users:read`를 받고 `a,,b`는 거절한다.
- [ ] **Step 3: 실패하는 흐름을 쓴다.** `ids.test.ts`를 `describe(\`여러 ID 조회 (${target.name})\`)`로 만들고 다음 테스트를 넣는다.
  - `filter[id]로 사용자·역할·글·권한을 한 번에 가져온다`
    - 사용자: `newUser()` 둘. admin이 `filter[id]=${a},${b},${randomUUID()}`로 조회하면 id 집합이 `[a, b]`이고 `meta.page.total`은 2다.
    - 역할: admin이 `POST /roles`로 둘을 만든다. 결과 검사는 사용자와 같다.
    - 글: 한 사용자가 `POST /posts`로 둘을 만든다. 결과 검사는 사용자와 같다.
    - 권한: `filter[id]=posts:manage,users:read,nope:none`은 `["posts:manage","users:read"]`다.
  - `filter[id]도 페이지를 따른다`(Review Focus 1·3): 사용자 3명을 `page[size]=2`로 조회한다.
    - 첫 페이지는 2행이고 `meta.page.total`은 3이다.
    - `links.next`에 `filter%5Bid%5D=`가 있다.
    - `links.next`를 그대로 GET하면 남은 1행이 온다.
  - `filter[id]는 볼 수 없는 글을 드러내지 않는다`(Review Focus 2): A의 초안 글 id를 B가 `GET /posts?filter[id]=<id>`로 조회한다. 결과는 `data: []`, `total` 0이다.
  - `filter[id]가 비었거나 101개거나 형식이 틀리면 400이다`: `""`, `a,,b`, uuid 101개, `not-a-uuid`가 모두 400이고 `codes`는 `["jsonapi.invalid_query"]`, 첫 오류의 `source.parameter`는 `"filter[id]"`다.
- [ ] **Step 4: 실패를 확인한다.** `pnpm --filter @ai-template/mock test`와 `pnpm conformance mock ids.test.ts`가 실패해야 한다.
- [ ] **Step 5: 목을 구현한다.** 쉼표로 나누는 일은 `query.ts`의 `commaSeparated`가 아니라 `idListFilter` 안에서 한다. 필터 문구 규칙이 달라서다. 각 목록 서비스는 `id`가 있으면 `Set`으로 거른 뒤 기존 정렬과 `pageOf`를 그대로 쓴다.
- [ ] **Step 6: 규약 문서에 D5를 적는다.**
- [ ] **Step 7: 통과를 확인한다.** 목 테스트, `pnpm conformance mock`, `pnpm check`가 모두 PASS여야 한다.
- [ ] **Step 8: 커밋한다.** 메시지는 `feat(contract): 참조 목록에 filter[id] 추가`다.

### Task 3: 관리자 파일 목록 `GET /files` (계약·목·흐름)

**Files:**
- Modify: `contract/typespec/src/resources/files.tsp`. `FileCollectionDocument`를 더하고 D3대로 `Files.list`를 더한다.
- Modify: `contract/mock/src/modules/files/{routes,service}.ts`에 `Files_list`와 `listFiles`를 더하고, `canRead`가 `files:read` 보유자를 통과시키게 한다.
- Test: `contract/mock/test/files.test.ts`, `contract/conformance/test/flows/files.test.ts`

**Interfaces:**
- Consumes: Task 2의 `idListFilter("uuid")`, Task 1의 `files:read`
- Produces:
  - 계약 operation `Files_list`(`GET /api/v1/files`). 응답은 `JsonApi.Ok<FileCollectionDocument> | AuthErrors | CommonErrors`이고 `x-jsonapi-sort #["createdAt","filename","size"]`다.
  - 목 `listFiles(state, { q?, status?, owner?, id? }, sort, page): { rows: FileRow[]; total: number }`

- [ ] **Step 1: 계약을 고치고 생성 3단계를 돌린다.**
- [ ] **Step 2: 실패하는 흐름을 쓴다.** `files.test.ts`에 다음을 더한다.
  - `files:read가 있으면 모든 사용자의 파일을 찾고 남의 파일을 조회한다`
    - 준비: owner가 `uploadFile`로 ready 파일을 만들고, reader는 `userWith(["files:read"])`다.
    - `GET /files?filter[owner]=<owner>&filter[id]=<fileId>`는 `[fileId]`이고, 그 행에 `meta.downloadUrl`이 있다.
    - `GET /files/{id}`는 200이고 `meta.downloadUrl`이 있다.
    - reader가 그 파일을 `PATCH`하면 403 `permission.denied`다.
  - `파일 목록은 filter[status]·filter[q]·sort를 따르고 pending에는 downloadUrl이 없다`
    - 준비: 같은 owner가 `POST /files`로 pending 하나(`zeta-<고유>.png`)를, `uploadFile`로 ready 하나(`alpha-<고유>.png`)를 만든다.
    - `filter[owner]`에 `filter[status]=pending`을 더하면 pending만 오고 `meta.downloadUrl`은 undefined다.
    - `filter[owner]`에 `sort=filename`을 주면 alpha, zeta 순서다.
    - `filter[q]=ZETA-<고유>`면 zeta만 온다.
  - `files:read가 없으면 파일 목록을 보지 못한다`: 일반 사용자가 `GET /files`를 부르면 403 `permission.denied`다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm conformance mock files.test.ts`가 실패해야 한다.
- [ ] **Step 4: 목을 구현한다.** 같은 이름의 목 단위 테스트 3개도 `contract/mock/test/files.test.ts`에 더한다.
- [ ] **Step 5: 통과를 확인한다.** 목 테스트, `pnpm conformance mock`, `pnpm check`가 모두 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(contract): 관리자 파일 목록과 files:read 조회 추가`다.

### Task 4: 관리자 사용자 생성 `POST /users` (계약·목·흐름)

**Files:**
- Modify:
  - `contract/typespec/src/resources/users.tsp`: `UserCreateAttributes`, `UserCreateRelationships{ roles?: JsonApi.ToMany<"roles"> }`, `UserCreateDocument`, `Users.create`
  - `contract/typespec/src/resources/audit-logs.tsp`: `"user.created"`
- Modify:
  - `contract/mock/src/modules/users/management.ts`: `createUser`
  - `contract/mock/src/modules/users/routes.ts`: `Users_create`
  - `contract/mock/src/core/audit.ts`: 행위 목록
- Test: `contract/mock/test/users.test.ts`, `contract/conformance/test/flows/users.test.ts`

**Interfaces:**
- Consumes: 목 `createAccount(store, NewAccount, now)`(`accounts.ts`). `verified: true`, `roleNames`를 쓴다. 역할 검사와 권한 상승 검사는 `updateUser`의 함수를 그대로 쓴다.
- Produces:
  - 계약 operation `Users_create`(`POST /api/v1/users`). 응답은 `JsonApi.Created<UserDocument> | AuthErrors | NotFound | Conflict | BodyErrors | CommonErrors`이고 `x-permission users:manage`다.
  - 목 `createUser(state, principal, document, acceptLanguage): UserRow`
  - 감사 행위 `user.created`

- [ ] **Step 1: 계약을 고치고 생성 3단계를 돌린다.**
- [ ] **Step 2: 실패하는 흐름을 쓴다.** `users.test.ts`에 다음을 더한다.
  - `관리자가 만든 사용자는 바로 로그인하고 member 역할을 가진다`
    - admin이 `POST /users`(`email: uniqueEmail()`, `password: PASSWORD`, `name`)를 부르면 201이다. 응답의 `status`는 `"active"`이고 `emailVerifiedAt`은 null이 아니다.
    - `signIn(email, PASSWORD)`가 성공한다.
    - `GET /users/{id}?include=roles`의 `included`에 있는 역할 이름은 `["member"]`다.
    - `GET /audit-logs?filter[action]=user.created&filter[actor]=<adminId>`에 `targetId`가 새 id인 행이 있다.
  - `이메일은 정규화하고 대소문자만 다른 이메일은 중복이다`(Review Focus 5)
    - `" Foo-<고유>@Example.test "`로 만들면 저장된 email은 `foo-<고유>@example.test`다.
    - 같은 주소를 대문자로 다시 보내면 422 `validation.already_taken`이고 pointer는 `/data/attributes/email`이다.
  - `역할을 지정하면 그 역할만 갖고, 내 권한을 넘는 역할은 주지 못한다`
    - admin이 빈 `roles`로 만들면 역할이 없다.
    - `userWith(["users:manage"])`가 admin 역할 id(admin이 `GET /roles?filter[q]=admin`으로 찾는다)를 주려 하면 403 `permission.denied`다.
    - 없는 역할 id를 주면 404다.
  - `users:manage가 없으면 사용자를 만들지 못한다`: `userWith(["users:read"])`가 만들려 하면 403이다.
- [ ] **Step 3: 실패를 확인한다.** `pnpm conformance mock users.test.ts`가 실패해야 한다.
- [ ] **Step 4: 목을 구현한다.** 목 단위 테스트(같은 이름 4개)도 `contract/mock/test/users.test.ts`에 더한다. `management.ts` 머리 주석에 D6의 막는 순서를 적는다.
- [ ] **Step 5: 통과를 확인한다.** 목 테스트, `pnpm conformance mock`, `pnpm check`가 모두 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(contract): 관리자 사용자 생성 추가`다.

### Task 5: 관리자 사용자 삭제 `DELETE /users/{id}` (계약·목·흐름)

**Files:**
- Modify: `contract/typespec/src/resources/users.tsp`. 응답이 `JsonApi.NoContent | AuthErrors | NotFound | Conflict | UnprocessableEntity | CommonErrors`인 `Users.delete`를 더한다.
- Modify:
  - `contract/mock/src/modules/users/profile.ts`: `deleteMe`의 익명화 단계(개인정보 지우기, `clearRoles`, `removeUnreferenced`, `closeAccount`)를 `accounts.ts`의 `deleteAccount(state, user, actorId)`로 옮긴다. `deleteMe`는 최근 로그인과 마지막 admin 검사 뒤에 이 함수를 부른다.
  - `contract/mock/src/modules/users/management.ts`: `deleteUser`
  - `contract/mock/src/modules/users/routes.ts`: `Users_delete`
- Test: `contract/mock/test/users.test.ts`, `contract/conformance/test/flows/users.test.ts`

**Interfaces:**
- Consumes: 목 `protectLastAdmin(store, user)`, `updateUser`의 권한 상승 검사, `recordAudit`
- Produces:
  - 계약 operation `Users_delete`, `x-permission users:manage`
  - 목 `deleteAccount(state, user: UserRow, actorId: string): void`, `deleteUser(state, principal, userId): void`

- [ ] **Step 1: 계약을 고치고 생성 3단계를 돌린다.**
- [ ] **Step 2: 실패하는 흐름을 쓴다.** `users.test.ts`에 다음을 더한다.
  - `관리자가 사용자를 지우면 익명화되고 세션과 아바타가 사라진다`(Review Focus 4)
    - 준비: user가 `uploadFile`로 올린 파일을 `PATCH /me`의 `relationships.avatar`로 단다.
    - admin이 `DELETE /users/{id}`를 부르면 204다.
    - `user.api.GET("/api/v1/me")`는 401이다.
    - `GET /users/{id}`는 `status` `"deleted"`, `email` null, `name` null이다.
    - 아바타 `GET /files/{avatarId}`를 admin이 아닌 다른 `newUser()`가 부르면 404다.
    - `signIn(email, password)`는 실패한다.
    - `GET /audit-logs?filter[action]=user.deleted&filter[actor]=<adminId>`에 대상 행이 있다.
  - `탈퇴한 사용자를 다시 지우면 409, 없는 사용자는 404다`
  - `자기 자신과 나보다 권한이 큰 사용자는 지우지 못한다`
    - 준비: manager는 `userWith(["users:manage"])`다.
    - manager가 자기 자신을 지우면 403이다.
    - manager가 `userWith(["users:manage","roles:read"])`를 지우면 403이다.
  - `users:manage가 없으면 사용자를 지우지 못한다`: 403
- [ ] **Step 3: 실패를 확인한다.** `pnpm conformance mock users.test.ts`가 실패해야 한다.
- [ ] **Step 4: 목을 구현한다.** 목 단위 테스트를 더한다. 흐름과 같은 이름의 4개에 `마지막 활성 admin은 다른 관리자가 지우지 못한다`를 더한다. 이 테스트는 적합성에서 시드 admin을 바꿀 수 없어서 단위 테스트에만 둔다. 등록된 권한을 모두 가진 커스텀 역할의 사용자가 유일한 admin을 지우면 422 `role.last_admin_protected`다. 기존 `DELETE /me` 단위 테스트도 그대로 통과해야 한다.
- [ ] **Step 5: 통과를 확인한다.** 목 테스트, `pnpm conformance mock`, `pnpm check`가 모두 PASS여야 한다.
- [ ] **Step 6: 커밋한다.** 메시지는 `feat(contract): 관리자 사용자 삭제 추가`다.

### Task 6: FastAPI `files:read`·권한 단건·`filter[id]`

**Files:**
- Create: `templates/fastapi/src/app/modules/files/permissions.py`. `FILES_READ = Permission("files:read", "Read every user's files.", "files")`와 `PERMISSIONS`를 둔다.
- Modify:
  - `modules/files/__init__.py`: 내보내기
  - `modules/registry.py`: `*files.PERMISSIONS`
  - `modules/roles/schemas.py`: `PermissionCode.FILES_READ`, `PermissionFilter(FilterModel)`가 `NoFilter`를 대신한다
  - `modules/roles/router.py`: `PERMISSIONS_GET`, 목록 필터
  - `modules/roles/service.py`: `get_permission`
- Modify:
  - `core/jsonapi/query.py`: `IdList`, `CodeList` 타입
  - `UserFilter`, `RoleFilter`, `PostFilter`에 `id: Omittable[IdList]`(맨 뒤)
  - 각 `repository.page`에 `ids` 조건을 더한다
- Test:
  - `core/jsonapi/tests/test_query.py`
  - `modules/roles/tests/test_api.py`, `modules/roles/tests/test_permissions.py`(코드 목록에 `files:read`)
  - `modules/users/tests/test_admin.py`, `modules/posts/tests/`의 목록 테스트

**Interfaces:**
- Consumes: Task 1~2의 계약, `ID_LIST_PROBLEM` 문구
- Produces:
  - `IdList = Annotated[tuple[uuid.UUID, ...], BeforeValidator(...), WithJsonSchema({"type": "string"})]`
  - `CodeList`는 항목이 `str`인 것만 다르다. 오류는 `PydanticCustomError("id_list", "Input should be a comma-separated list of 1 to 100 ids")`라서 detail이 목과 같다.
  - `service.get_permission(registry, code: str) -> Permission`. 없으면 404 `resource.not_found`다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `test_id_list_parses_unique_uuids`
  - `test_id_list_rejects_empty_item_over_100_and_bad_uuid`. detail이 위 문구와 같은지 본다.
  - `test_get_permission_by_code`, `test_get_unknown_permission_is_404`, `test_get_permission_requires_roles_read`
  - `test_list_users_by_ids`, `test_list_posts_by_ids_hides_others_drafts`, `test_list_roles_by_ids`, `test_list_permissions_by_ids`
- [ ] **Step 2: 구현한다.** 그다음 `uv run poe gen`을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `uv run poe check --fast`가 PASS여야 한다. `pnpm spec-compare --subset contract/openapi.yaml templates/fastapi/openapi.json`도 PASS여야 한다. 이 시점에는 Task 3~5의 operation이 아직 없어서 `--subset`으로 비교한다. pytest는 Task 12의 PR CI(`fastapi`, `conformance-fastapi`)에서 확인한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(fastapi): files:read·권한 단건 조회·filter[id] 구현`이다.

### Task 7: FastAPI 관리자 파일 목록

**Files:**
- Modify:
  - `modules/files/schemas.py`: `FileFilter`(q, status, owner, id), 컬렉션 문서
  - `modules/files/router.py`: `LIST = CollectionOperation(name="list", permission=FILES_READ.code, sort=("createdAt","filename","size"), filter=FileFilter, …)`
  - `modules/files/repository.py`: `page`
  - `modules/files/service.py`: `list_files`. `can_read`는 `FILES_READ.code in viewer.permissions`면 참이다.
- Test: `modules/files/tests/test_api.py`

**Interfaces:**
- Consumes: Task 6의 `IdList`, `FILES_READ`
- Produces: `repository.page(session, *, q, status, owner_id, ids, sort, window) -> tuple[list[File], int]`. `users/repository.page`와 같은 꼴이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `test_list_files_requires_files_read`
  - `test_list_files_filters_and_sorts`: q, status, owner, id와 `sort=filename`을 확인한다.
  - `test_list_files_ready_rows_have_download_url`
  - `test_files_read_can_get_but_not_change_others_file`
- [ ] **Step 2: 구현한다.** 그다음 `uv run poe gen`을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `uv run poe check --fast`와 `spec-compare --subset`이 PASS여야 한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(fastapi): 관리자 파일 목록 구현`이다.

### Task 8: FastAPI 관리자 사용자 생성·삭제

**Files:**
- Modify:
  - `core/audit.py`: `AuditLogAction.USER_CREATED = "user.created"`
  - `modules/users/schemas.py`: 생성 문서
  - `modules/users/service/management.py`: `create_user`, `delete_user`
  - `modules/users/service/accounts.py`: `delete_account`. `profile.delete_me`에서 익명화 단계를 옮겨 와서 `delete_me`와 `delete_user`가 같이 쓴다.
  - `modules/users/router.py`: `CREATE`, `DELETE`
- Test: `modules/users/tests/test_admin.py`, `modules/users/tests/test_me.py`(기존 테스트가 그대로 통과해야 한다)

**Interfaces:**
- Consumes:
  - `accounts.create_account(session, *, email, password, name, locale, verified=True, role_names=…)`
  - `IntegrityError`/`violates(error, "uq_users_email")`를 422로 바꾸는 방식(`auth/service/accounts.py register`)
  - `protect_last_admin`
  - `PATCH`의 권한 상승 검사
- Produces:
  - `management.create_user(session, actor, document, accept_language) -> User`
  - `management.delete_user(session, storage, actor, user_id) -> None`
  - `accounts.delete_account(session, user, *, actor_id) -> list[str]`: 지울 스토리지 키를 돌려준다. 커밋 뒤에 `files.delete_objects`를 부른다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `test_create_user_is_verified_member_and_audited`
  - `test_create_user_normalizes_email_and_rejects_duplicate`
  - `test_create_user_role_escalation_is_403`, `test_create_user_unknown_role_is_404`
  - `test_delete_user_anonymizes_and_revokes_sessions`
  - `test_delete_user_order`: 404 → 409 → 자기 자신 403 → 권한이 큰 사용자 403 순서
  - `test_delete_user_last_admin_is_422`
- [ ] **Step 2: 구현한다.** 그다음 `uv run poe gen`을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `uv run poe check --fast`가 PASS여야 한다. 이번에는 `pnpm spec-compare contract/openapi.yaml templates/fastapi/openapi.json`을 `--subset` 없이 돌려 PASS를 확인한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(fastapi): 관리자 사용자 생성·삭제 구현`이다.

### Task 9: NestJS `files:read`·권한 단건·`filter[id]`

**Files:**
- Modify:
  - `src/core/security/permissions.ts`: `PERMISSION_CODES`
  - `src/modules/roles/permissions.ts`: `descriptions`
  - `src/modules/roles/operations.ts`: `getPermission`, 목록의 `filters: { id }`
  - `src/modules/roles/service.ts`, `controller.ts`
- Modify:
  - `src/core/jsonapi/`의 zod 스키마 `idList(item)`
  - `users/admin.operations.ts`, `roles/admin.operations.ts`, `posts/operations.ts`의 `filters` 맨 뒤에 `id`
  - 각 `repository.list`의 `where`에 `id: { in }`
- Modify: `files:read`가 빠져 실패할 하드코딩 코드 목록 테스트들. 모두 `audit-logs:read`를 표식으로 찾는다.
  - `tests/integration/permissions.test.ts`, `tests/integration/seed.test.ts`
  - `scripts/tests/gen-bootstrap.test.ts`, `scripts/gen-module-oracles.ts`, `scripts/tests/fixtures/generated-oracles.ts`
  - `src/modules/roles/tests/seed.test.ts`, `src/modules/roles/tests/permissions.test.ts`
  - `src/core/http/tests/operation-guard.test.ts`
- Test: `src/core/jsonapi/tests/`의 query 테스트, `src/modules/roles/tests/`, `tests/integration/{users,posts,roles,permissions}.test.ts`

**Interfaces:**
- Produces: `idList(item: z.ZodType<string>)`. 쉼표로 나누고 1~100개, 중복 제거, 빈 항목은 거절한다. 실패하면 기존 `parseQuery`처럼 400 `source.parameter: "filter[id]"`다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - unit: `idList splits unique ids and rejects empty, over 100 and bad uuid`, `getPermission returns code or 404`
  - integration: `lists users/roles/posts/permissions by filter[id]`, `filter[id] hides other users' drafts`
- [ ] **Step 2: 구현한다.** 그다음 `pnpm --dir templates/nestjs gen`을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `pnpm --dir templates/nestjs check --fast`가 PASS여야 한다. `pnpm spec-compare --subset contract/openapi.yaml templates/nestjs/openapi.json`도 PASS여야 한다. integration은 PR CI(`nestjs`, `conformance-nestjs`)에서 확인한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(nestjs): files:read·권한 단건 조회·filter[id] 구현`이다.

### Task 10: NestJS 관리자 파일 목록

**Files:**
- Modify:
  - `src/modules/files/operations.ts`: `listFiles`(D3, `permission: "files:read"`, `defaultSort: "-createdAt"`)
  - `src/modules/files/{controller,service,repository}.ts`
  - `src/modules/files/policies.ts`: `readableFileIds`가 `files:read` 보유자에게 모든 id를 돌려준다
  - `files.module.ts`
- Test: `tests/integration/files.test.ts`

**Interfaces:**
- Consumes: Task 9의 `idList`
- Produces: `FilesRepository.list(tx, query: ParsedQuery) -> { rows, total }`. detached 파일은 뺀다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** Task 7과 같은 네 경우다. 이름은 `lists files only with files:read`, `filters and sorts files`, `ready rows carry downloadUrl`, `files:read reads but cannot change others' files`.
- [ ] **Step 2: 구현한다.** 그다음 gen을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `check --fast`와 `spec-compare --subset`이 PASS여야 한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(nestjs): 관리자 파일 목록 구현`이다.

### Task 11: NestJS 관리자 사용자 생성·삭제

**Files:**
- Modify:
  - `src/core/audit/actions.ts`: `user.created`
  - `src/modules/users/admin.operations.ts`: `createUser`, `deleteUser`
  - `src/modules/users/admin.service.ts`
  - `src/modules/users/admin.controller.ts`
  - `src/modules/users/users.module.ts`: `satisfies Pick<UsersAdminService, …>` 목록에 새 메서드 둘
- Modify: `src/modules/users/me.service.ts`. `delete`의 공통 단계(잠금, 세션 폐기, 아바타 detach, `anonymizeUser`)를 `deleteAccount(tx, userId, actorId)`로 옮겨 같이 쓴다.
- Test: `src/modules/users/tests/admin.test.ts`, `tests/integration/users.test.ts`, `tests/integration/last-admin.test.ts`

**Interfaces:**
- Consumes:
  - `hashPassword`, `AuthRepository.create`, `RolesRepository.assign`
  - `isUniqueViolation(error, "email")`
  - `canGrant`(escalation.ts), `assertNotLastActiveAdmin`
- Produces: `UsersAdminService.create(principal, document, acceptLanguage)`, `UsersAdminService.delete(principal, id)`

- [ ] **Step 1: 실패하는 테스트를 쓴다.** Task 8과 같은 일곱 경우를 영어 이름으로 쓴다. last-admin은 `tests/integration/last-admin.test.ts`에 `admin DELETE /users/{id} keeps the last active admin`으로 더한다.
- [ ] **Step 2: 구현한다.** 그다음 gen을 돌린다.
- [ ] **Step 3: 로컬 검사를 확인한다.** `check --fast`가 PASS여야 한다. 이어서 `--subset` 없는 `pnpm spec-compare contract/openapi.yaml templates/nestjs/openapi.json`과 `pnpm spec-compare --schemas contract/openapi.yaml templates/nestjs/openapi.json`이 PASS여야 한다.
- [ ] **Step 4: 커밋한다.** 메시지는 `feat(nestjs): 관리자 사용자 생성·삭제 구현`이다.

### Task 12: 문서와 전체 검증

**Files:**
- Modify: `templates/fastapi/docs/recipes/permission.md`, `templates/nestjs/docs/recipes/permission.md`. 권한 코드 예시나 목록이 있으면 `files:read`를 반영하고, 없으면 그대로 둔다.

- [ ] **Step 1: 전체 검사를 돌린다.** `pnpm check`, `pnpm conformance mock`, CI와 같은 spec-compare 세 줄이 모두 PASS여야 한다.
- [ ] **Step 2: PR CI를 확인한다.** push와 PR은 사용자가 승인한 뒤에 한다. `check`, `fastapi`, `nestjs`, `conformance-fastapi`, `conformance-nestjs`, `conformance-mock`, `nextjs`, `expo` 작업이 초록이어야 M0가 끝난다. 실패하면 그 Task로 돌아가 고친다.
