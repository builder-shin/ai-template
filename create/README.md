# 프로젝트 생성 CLI

저장소 루트에서 `pnpm new --help`로 단독·조합 생성 명령을 확인한다.

단독 템플릿은 fastapi, nestjs, nextjs, nextjs-admin, expo다. `pnpm new <대상> --template expo [--name <이름>] [--no-git]`은 iOS·Android 앱을 만든다. Expo의 package 이름·README·app-identity.json을 프로젝트 이름으로 설정한다. scheme은 aitpl-<이름>, iOS는 com.example.<이름>, Android는 하이픈을 밑줄로 바꾸며 Java 예약어에는 app_을 붙인다. 배포 전에 조직의 실제 bundle/application ID를 선택하고 네이티브 앱을 다시 빌드한다. 다음 명령은 pnpm setup이다.

FastAPI가 있는 프로젝트는 이름 `fastapi`를 예약한다. 템플릿의 개발 compose 이름과 겹치므로 대상 폴더 이름과 `--name` 모두 거절하며, 다른 `--name`을 지정한다. 단독 nextjs·nextjs-admin은 허용한다. 다른 로컬 compose 프로젝트와도 이름이 겹치지 않도록 사용자가 고른다. 같은 이름은 볼륨을 공유한다.

조합은 앱의 workspace 패키지 이름인 `api`·`web`·`admin`·`mobile`도 예약한다. 대상 폴더 이름과 `--name` 모두 오류 2로 거절하며, 다른 `--name`을 지정한다. 단독 프로젝트는 네 이름을 허용한다.

FastAPI 템플릿은 compose 이름을 고정하지 않는다. CLI는 생성한 `compose.yaml` 맨 앞에 설명 주석과 `name: <이름>`을 삽입하고 앱 이미지 값만 바꾼다. 템플릿에 이미 최상위 `name`이 있으면 지우도록 안내하고 실패한다.

CLI 위치가 git 저장소 루트와 맞아야 한다. Windows에서는 경로의 대소문자나 8.3 짧은 이름이 달라도 실제 같은 위치로 인정한다. 다른 폴더 구조에서 실행하면 배치 오류로 거절한다. 대상은 원본 저장소의 어느 worktree 안에도 둘 수 없다.

대상 경로의 드라이브나 공유를 찾을 수 없으면 폴더를 만들기 전에 거절하고 접근 가능한 위치를 지정하도록 안내한다.

실패는 `pnpm new: <문제> — <고치는 방법>` 한 줄로 알린다. 문제에는 시스템 오류 코드와 경로, 일반 오류 이름과 원인, git stderr의 첫 줄, 또는 잘못 지정한 옵션의 원인을 포함한다. 잘못된 이름을 포함한 사용법 오류는 종료 코드 2, git·pnpm 단계가 SIGINT·SIGTERM으로 끝나면 130(주로 POSIX), 그 밖의 오류는 1이다. 기존 빈 폴더는 유지하고 생성한 항목만 넣는다. 실패하면 생성한 항목과 새 부모 폴더를 재시도하며 정리하고, 정리도 실패하면 원래 원인과 남은 경로를 함께 알린다.

생성 중 Ctrl+C로 중단하면 대상 옆의 임시 폴더 `aitpl-<이름>-XXXXXX`가 남을 수 있으므로 지운다. 새 대상은 완성한 임시 폴더를 한 번에 옮기지만, 기존 빈 대상에 항목별로 옮기는 도중 중단하면 대상도 일부 채워질 수 있으므로 생성된 항목을 비운다. 옮긴 뒤 git 단계에서 중단하면 새 대상과 기존 빈 대상 모두 첫 커밋 없이 또는 일부 지워진 채 남을 수 있으므로 대상을 지우고 다시 만든다(`--no-git` 제외). CLI는 동기 실행이고 tsx 아래에서 돌며 Windows의 pnpm 자식은 숨겨서 실행하므로 중단 시 정리를 보장하지 않는다.

git 사용자 정보가 없으면 저장소를 초기화하고 파일을 스테이징한 뒤 `user.name`·`user.email` 설정과 출처를 담은 첫 커밋 명령을 안내한다.

첫 커밋은 복사한 템플릿 파일을 이름 목록으로 강제 추가하고 원본 인덱스의 실행 권한을 보존한다. 사용자의 전역 excludes가 `.env.example`, `.claude/`, `.mcp.json`을 무시해도 해당 파일을 빠뜨리지 않는다. 조합에서 새로 만든 파일도 프로젝트의 ignore 규칙에 따라 추가하며 설치물과 캐시는 포함하지 않는다.

조합 자산과 루트 `.gitattributes`·`.editorconfig`는 HEAD의 추적 내용만 복사한다. 이 입력에 미커밋 변경이 있으면 먼저 커밋하도록 안내한다. 프론트 환경 예제의 API·실시간 키와 package.json의 엔진·도구 버전이 빠졌으면 설치 전에 고치도록 안내한다.

조합은 `--api fastapi|nestjs`에 `--web`, `--admin`, `--mobile` 가운데 하나 이상을 지정한다. 프론트 템플릿의 추적 계약은 루트 `contract/`에 한 번 복사하고 앱 안에는 두지 않는다. 두 프론트의 계약은 경로·바이트·실행 권한이 같아야 하며 다르면 생성 전에 거절한다. TypeSpec·OpenAPI·목은 프론트들이 함께 쓰는 계약 하나다. 각 프론트의 `gen.config.json`은 `{ "openapi": "../api/openapi.json", "contract": "../../contract" }`이며 workspace 패키지는 `apps/api`, 있는 프론트, `contract/*`다.

잠금 파일의 앱 importer(`.`)는 `apps/<앱>`으로 옮기고 `contract/<패키지>`는 루트 경로를 유지한다. 같은 계약 importer·패키지·snapshot 키는 해석이 같을 때만 합친다. snapshot의 `optional` 표시는 pnpm이 다시 계산하므로 비교하지 않고, 모든 프론트가 optional일 때만 남긴다. 계약 importer 목록과 도구 설치 문서도 같아야 한다. 충돌은 키와 두 앱 이름, 잠금 파일을 맞추는 방법으로 안내한다. 루트·api를 풀고 모든 프론트 importer·패키지 resolution·snapshot의 해석 보존을 확인한 뒤 frozen 설치와 각 프론트 gen을 실행한다.

workspace의 minimumReleaseAge·overrides는 두 프론트에서 같아야 하고 allowBuilds는 같은 키의 값이 같아야 한다(합집합). 차이가 있으면 두 값과 수정 방법을 안내하며 TypeScript override는 템플릿 버전으로 유지한다. 저장소 verify-templates도 이 설정을 비교한다. 계약 검사의 상대 참조를 위해 `tsconfig.base.json`·`docs/conventions/`는 루트와 각 프론트에 복사한다. 루트 Node 타입·Vitest·YAML 버전은 첫 프론트의 검증한 버전을 쓴다.

조합 생성기는 프론트 앱 목록으로 앱 경로·workspace·gen·하네스를 정한다. 루트 package·turbo 설정과 CI는 생성할 때 있는 앱만 남기며 setup·check·E2E·hook은 실행할 때 `apps/*/package.json`의 배치를 읽는다. 공유 계약 변경은 모든 프론트의 Stop hook에 전달한다. admin의 앱 이름은 admin이며 이미지도 조합 루트 문맥에서 빌드하고 포트 3001을 쓴다.

E2E는 프론트의 app.config.json에서 ports.e2e를 읽고 api e2e:serve에 --web-url로 넘긴다. pnpm run은 첫 --도 그대로 전달하므로 서버 옵션 앞에는 --를 더하지 않고, 자식 명령 앞에만 --를 둔다. 범용 frontend-e2e 실행기는 받은 API·메일·최근 로그인 값과 앱 Origin을 대상 환경으로 바꾸며 web만 OAuth URL을 요구한다. 관리 앱은 시드 관리자 두 변수를 요구한다.

MCP는 서버 이름으로 합친다. 같은 이름·같은 설정은 하나이며, 설정이 다르면 앱의 서버 설정을 맞추도록 안내하고 실패한다. 비밀 스캔은 생성 목록의 첫 프론트 도구로 한 번만 실행한다.

생성한 조합에서는 루트·각 프론트 사본의 공통 파일을 함께 맞춘다: `tsconfig.base.json`, `docs/conventions/`.

## 모바일 조합

`--api fastapi|nestjs`와 `--web`, `--admin`, `--mobile`의 비어 있지 않은 조합을 지원한다. 예: `pnpm new ../my-product --api nestjs --web --admin --mobile`. 기존 web/admin의 루트 잠금과 NestJS API 독립 잠금은 유지한다. 모바일은 `apps/mobile/pnpm-workspace.yaml`·`pnpm-lock.yaml`로 독립 설치하며 앱 importer·정확한 native peer closure·도구 문서를 보존한다. standalone contract importer만 제거하고 도달하지 않는 계약 전용 노드만 정리한다. 루트는 `contract/*`를 한 번 설치한다.

의존성이 없는 `tools/mobile` proxy가 기존 filter/Turbo 명령을 전달한다. `pnpm --filter mobile run check`·`gen` 등을 쓰고, 의존성 변경과 exec는 `pnpm --dir apps/mobile`로 한다. 생성 시 루트 frozen 설치 뒤 모바일 frozen 설치를 확인하고 web→admin→mobile 순서로 gen을 실행한다. 모바일 gen의 `contractRoot`는 `../../contract`이며 실제 API의 `../api/openapi.json`에서 클라이언트를 만든다. gen/check/native 작업은 캐시하지 않는다.

`apps/mobile/mobile-defaults.json`에 공개 backend 개발 기본값을 추적한다. Android emulator는 10.0.2.2:8000, iOS simulator는 localhost:8000이며 명시한 EXPO_PUBLIC_* 값이 우선한다. `.env.example`만 바꾸고 실제 앱을 mock 모드로 남기지 않는다. release는 명시한 HTTPS 주소를 요구한다. 생성된 private OAuth callback은 API `.env.example` allowlist에 추가된다. 실제 배포 설정에서도 기존 web callback과 함께 유지한다. 서명된 스토리지 URL은 기기에서 닿는 host로 발급하며 클라이언트가 바꾸지 않는다.

모바일에는 웹 Dockerfile·healthcheck가 없다. 실제 native E2E는 플랫폼·기기를 지정하며 조합의 E2E에는 기기에서 닿는 `E2E_MOBILE_API_URL`을 준비한다. Metro export를 네이티브 컴파일·기기 UI 검증으로 대신하지 않는다.
