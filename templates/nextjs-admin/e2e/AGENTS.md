# 관리 E2E

- 기본 대상은 실제 목이다. headless Chromium을 쓰고, 요소는 역할과 접근 가능한 이름으로 찾는다. 화면 문구는 `translator()`로 앱 i18nProvider 카탈로그에서 읽는다(기본 ko).
- admin은 운영 빌드·포트 3101, 목은 4111이다. `test:e2e`가 시작한 서버만 종료한다. 기존 서버는 재사용하지 않는다.
- 테스트는 12개다.
  - `auth.spec.ts` 5개: 로그인 뒤 글 목록과 로그아웃, 관리 권한 없는 계정의 거절(`auth.noAdminAccess`, 세션 쿠키 없음), httpOnly 세션 쿠키, 다른 출처 상태 변경의 403, English 전환
  - `posts.spec.ts` 6개: 목록의 검색·상태 필터·제목 정렬·페이지 이동, 생성, 수정, 상세의 작성자·상태 이름, 커버 이미지 업로드와 상세 표시, 실행 취소할 수 있는 삭제
  - `realtime.spec.ts` 1개: 역할에서 `posts:create`를 빼면 화면 이동 없이 만들기 버튼이 사라진다(`me.updated`). 연결은 `realtime.ts`의 `observeRealtime`으로 확인한다
- 계정은 시나리오마다 새로 만든다. `member()`는 일반 회원, `admin()`은 관리자다. `admin()`의 기본 권한은 `admin:access`·`posts:create`·`posts:manage`·`users:read`이며 인자로 바꿀 수 있다. 준비 데이터는 `owner.client`로 API에서 만든다.
- 쿠키를 실은 BFF 확인은 `page.request`로 한다. 브라우저 컨텍스트의 쿠키를 함께 보낸다. 쿠키 목록은 `context.cookies()`에서 읽는다.
- 계정 fixture를 가져올 때만 `registerHooks`로 `server-only` 표식을 비우고 JSON import 속성을 지정하며, 가져온 뒤 해제한다.
- `E2E_TARGET=fastapi|nestjs` 어댑터는 남아 있지만 백엔드 E2E 실행기와 CI는 M3에서 연다.
- 새 리소스를 등록하면 목록·쓰기·권한 흐름을 이 폴더에 더한다. 현재 화면이 있는 리소스는 posts이고, users는 참조 표시만 있다.
- 영상·스크린샷·trace는 저장하지 않는다. 테스트 가짜 비밀에는 `betterleaks:allow 사유: 설명`을 단다.
- 세션의 브라우저 도구 규칙이 공식 Playwright CLI skill보다 우선한다.
