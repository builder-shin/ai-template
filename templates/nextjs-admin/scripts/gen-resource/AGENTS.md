# 리소스 생성기

- 템플릿 루트에서 `pnpm gen:resource <복수형 이름> [--singular <끝 단어의 단수형>]`으로 실행한다. `../gen-resource.ts`는 CLI, 이 폴더는 계약·생성과 형식(`style.ts`)을 맡는다. 이름·변환은 web과 같이 쓰는 `../generator/`, 사본 시험 준비는 `../test/generator-copy.ts`다.
- 계약이 먼저다. `contract/openapi.yaml`에 브라우저가 부를 `GET /api/v1/<이름>`이 없으면 거절한다. `contract.ts`가 정렬·필터·관계·쓰기 필드·권한·경로를 계약에서 읽는다.
- BFF가 맡는 세션·인증 경로(`POST /sessions`, `/sessions/current`, `/me`, `/session-revocations`, 인증 흐름 POST)는 열지 않는다. `{id}` 경로가 그 구체 경로에 걸리면 그 메서드도 열지 않고 고칠 곳에 올린다. 쓰기 동작에 `x-permission`이 없으면 access 키를 빼고, access 키가 없는 동작은 `proxyRoutes`에도 열지 않고 고칠 곳에 올린다.
- 골든 `src/resources/posts`의 화면을 복사하고 이름을 바꾼다. 골든 테스트는 복사하지 않는다. `resource.ts`의 `defineResource` 값은 계약 값으로 바꾼다.
- `src/resources/index.ts`의 `declarations`·`resources`, `src/bff/routes.ts`의 `proxyRoutes`(계약에 있는 메서드만), `messages/{ko,en}.json`의 `resources.<이름>`에 등록한다. 선언 키의 빠진 라벨은 키 이름으로 채운다.
- 이름은 20자 이하 영어 소문자 복수형 kebab-case다. JavaScript 예약어와 `admin`·`bff`·`login`은 거절한다. 문자열의 리소스 이름은 kebab, 식별자는 camel·Pascal로 바꾼다.
- `gen:resource: 빼기`는 한 줄, `빼기 시작`·`빼기 끝`은 구간을 제외한다. `그대로`는 같은 줄의 이름을 보존하고 `고칠 곳 — 설명`은 검토 목록에 남긴다.
- 모든 입력·충돌과 포맷 결과를 확인한 뒤 쓴다. 기존 파일을 덮어쓰지 않으며 거절할 때 아무것도 쓰지 않는다.
- `pnpm test scripts/gen-resource.test.ts scripts/gen-resource scripts/generator`로 임시 사본의 생성·타입·린트·테스트와 거절·정리를 확인한다. 테스트 사본은 환경 파일을 읽거나 복사하지 않는다.
- [리소스 추가](../../docs/recipes/add-resource.md)에 출력할 고칠 곳과 편집 순서를 함께 반영한다.
