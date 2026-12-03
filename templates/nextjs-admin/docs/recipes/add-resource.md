# 리소스 추가

모든 명령과 경로는 이 프로젝트 루트 기준이다. 계약에 있는 리소스의 선언을 계약에서 만들고 골든 posts 화면을 초안으로 복사한다.

## 순서

1. 계약을 먼저 넓힌다. 새 리소스면 [계약 확장](change-contract.md) 순서로 TypeSpec과 목을 고치고 `pnpm gen`한다. `contract/openapi.yaml`과 생성물은 직접 고치지 않는다.
2. `pnpm gen:resource comments`를 실행한다. 이름은 20자 이하 영어 소문자 복수형 kebab-case다. 불규칙 단수형은 `people --singular person`처럼 준다. 계약에 `GET /api/v1/<이름>`이 없거나 화면·선언·프록시 경로·`resources.<이름>` 문구가 이미 있으면 아무것도 쓰지 않고 거절한다.
3. 선언을 검토한다. `src/resources/comments/resource.ts`의 정렬·필터·관계·쓰기 필드는 계약에서 왔다. 쓰기 동작에 `x-permission`이 없으면 access 키가 빠져 `canAccess`가 거부한다. 편집·만들기는 저장 전후로 레코드를 `GET {id}`로 읽으므로 show 권한도 함께 요구한다. 소유권으로 판정하는 동작은 권한 코드를 정해 넣고 `src/bff/routes.ts`에 그 메서드를 연다. 생성기는 access 키가 없는 동작과 BFF가 맡는 세션·인증 경로를 열지 않는다. `matchProxyRoute`도 `bffOwnedRoutes`를 404로 막는다.
4. 화면 필드를 맞춘다. 출력한 `경로:줄`의 고칠 곳을 따라 `List`·`Show`·`Create`·`Edit`의 필드·입력·선택지를 계약 속성으로 바꾼다. 계약에 없는 화면은 파일과 `index.tsx`의 등록을 지운다. 레코드에 서명 URL·토큰처럼 화면에만 둘 값(리소스 `meta` 등)이 있으면 `List`에 그 값을 뺀 `exporter`를 준다(`files/FileList.tsx`). 다른 리소스를 가리키는 참조 열(`ReferenceField`)은 그 리소스를 읽을 권한이 없으면 칸마다 오류 아이콘을 그리므로 `<CanAccess action="list" resource="<참조 리소스>">`로 열을 감싼다(`posts/PostList.tsx`의 작성자 열). 화면은 `@/admin`만 가져오고 원시 `div`·`span`·`section`, `style`, CSS, 색·px를 쓰지 않는다.
5. 메뉴 표시를 고른다. `index.tsx`의 `icon: resourceIcons.<그림>`(그림이 없으면 `src/admin/core/icons.tsx`의 `resourceIcons`에 lucide 아이콘을 더한다)과 `options: { group: "<그룹>" }`을 정한다. 그룹은 `content`·`users`·`system` 중에서 고르고 새 그룹이면 `menu.groups.<그룹>` 문구를 더한다. 목록의 상태 열은 선택지의 `color`(Astryx Token 색)로 칠하는 `StatusField`, 행 끝은 보기·편집·삭제 `RowActions` 열이다. 화면이 없는 동작은 메뉴에서 저절로 빠진다.
6. `messages/ko.json`·`messages/en.json`의 `resources.comments` 이름·설명(`description`, 제목 아래 한 줄)·필드·선택지 문구를 고친다. 골든 posts 문구를 복사했으므로 설명을 새 리소스에 맞게 바꾼다. 키 이름으로 채운 라벨도 번역한다.
7. 테스트를 쓴다. 화면 옆에 `renderAdminApp`으로 렌더·권한·저장 테스트를 두고 `e2e/`에 역할·번역한 이름으로 흐름을 더한다.

조합 프로젝트에서는 루트에서 `pnpm --filter admin gen:resource <이름>`을 실행한다. 계약은 앱 안이 아니라 루트 `contract/`에 있다.

골든 코드의 `gen:resource:` 표시에서 `빼기`는 한 줄, `빼기 시작`·`빼기 끝`은 구간을 제외한다. `그대로`는 같은 줄을 바꾸지 않는다. `고칠 곳 — 설명`은 새 리소스에 남기고 출력한다. 생성한 리소스는 편집할 소스이며 `pnpm gen`의 생성물과 다르다.

## 확인

개발 서버를 종료한 뒤 순서대로 실행한다. E2E의 3101·4111은 비워 둔다.

```sh
pnpm fix
pnpm check
pnpm build
pnpm test:e2e
```
