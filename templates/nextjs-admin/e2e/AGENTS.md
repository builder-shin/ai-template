# 관리 E2E

- 기본 대상은 실제 목이다. headless Chromium을 쓰고, 요소는 역할과 접근 가능한 이름으로 찾는다. 화면 문구는 `translator()`로 앱 i18nProvider 카탈로그에서 읽는다(기본 ko). Astryx 내부 문구(쪽 버튼 등)는 `astryxKo(키)`로 Admin이 쓰는 Astryx 한국어 모듈에서, 언어 메뉴 이름은 `localeName()`으로 i18nProvider의 로케일 목록에서 읽는다. 하드코딩한 화면 문구를 쓰지 않는다(D23). 계정 이름·권한 설명처럼 서버 데이터인 문자열은 그대로 쓴다.
- admin은 운영 빌드·포트 3101, 목은 4111이다. `test:e2e`가 시작한 서버만 종료한다. 기존 서버는 재사용하지 않는다.
- 테스트는 26개다.
  - `auth.spec.ts` 5개: 로그인 뒤 글 목록과 로그아웃, 관리 권한 없는 계정의 거절(`auth.noAdminAccess`, 세션 쿠키 없음), httpOnly 세션 쿠키, 다른 출처 상태 변경의 403, English 전환
  - `posts.spec.ts` 7개: 목록의 검색·상태 필터·제목 정렬·페이지 이동, 쿼리 저장 대화상자의 이름 칸 초점, 생성, 수정, 상세의 작성자·상태 이름, 커버 이미지 업로드와 상세 표시, 실행 취소할 수 있는 삭제
  - `realtime.spec.ts` 3개: 역할에서 `posts:create`를 빼면 화면 이동 없이 만들기 버튼이 사라진다(`me.updated`). 계정을 비활성화하면(`session.revoked`), 역할에서 `admin:access`를 빼면(`me.updated`) 열린 화면이 `/login`으로 간다. 연결은 `realtime.ts`의 `observeRealtime`으로 확인한다
  - `users.spec.ts` 3개: 사용자 생성과 상세의 역할·그 계정의 API 로그인(`apiLogin`), 비활성화·역할 교체 뒤 목록 상태와 상세 역할, 자기 자신 삭제의 403 오류 알림과 다른 사용자 삭제의 탈퇴 상태
  - `roles.spec.ts` 2개: 역할 생성과 상세의 권한 설명, 시스템 역할 편집 화면에 삭제 버튼이 없음과 일반 역할 삭제
  - `audit-logs.spec.ts` 1개: 내 계정의 기록에서 행위 필터로 로그인 성공(`session.login_succeeded`)을 거르고 행위자 이름·상세의 대상 링크를 본다
  - `files.spec.ts` 1개: 회원이 API로 올린 파일의 목록 소유자·크기·상태와 상세의 내려받기 링크(실제 내려받기)·이미지
  - `components.spec.ts` 4개: RichTextField 본문 가두기, RichTextInput 툴바 방향키 초점·이미지 손잡이 크기 조절, 열 선택 Popover와 Inspector 서랍의 실제 포인터 끌기. `playwright.config.ts`가 `E2E_FIXTURES=1`로 빌드해 생기는 `/e2e-fixtures` 고정 화면(`src/app/e2e-fixtures`, 인증 없는 메모리 데이터)을 쓴다. 고정 화면 필드 이름은 ra-core `getFieldLabelTranslationArgs`로 카탈로그에서 읽는다
- 계정은 시나리오마다 새로 만든다. `member()`는 일반 회원, `admin()`은 관리자다. `admin()`의 기본 권한은 `admin:access`·`posts:create`·`posts:manage`·`users:read`이며 인자로 바꿀 수 있다. 준비 데이터는 `owner.client`로 API에서 만든다.
- 쿠키를 실은 BFF 확인은 `page.request`로 한다. 브라우저 컨텍스트의 쿠키를 함께 보낸다. 쿠키 목록은 `context.cookies()`에서 읽는다.
- 계정 fixture를 가져올 때만 `registerHooks`로 `server-only` 표식을 비우고 JSON import 속성을 지정하며, 가져온 뒤 해제한다.
- `E2E_TARGET=fastapi|nestjs` 어댑터는 남아 있지만 백엔드 E2E 실행기와 CI는 M3에서 연다.
- 새 리소스를 등록하면 목록·쓰기·권한 흐름을 이 폴더에 더한다. 현재 화면이 있는 리소스는 posts·users·roles·permissions·audit-logs·files다. users 시나리오의 관리자는 `users:manage`보다 큰 권한이 없으므로 준비 역할은 관리자 권한 안(`roles:read`)으로 만든다(내 권한을 넘는 역할·사용자는 403).
- 영상·스크린샷·trace는 저장하지 않는다. 테스트 가짜 비밀에는 `betterleaks:allow 사유: 설명`을 단다.
- 세션의 브라우저 도구 규칙이 공식 Playwright CLI skill보다 우선한다.
