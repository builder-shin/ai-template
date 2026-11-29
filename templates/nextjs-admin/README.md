# Next.js admin

ra-core와 Astryx로 관리 화면을 만드는 독립 BFF 템플릿이다. 브라우저는 BFF(`/bff/*`)만 부르고 토큰은 서버의 암호화 쿠키에 둔다. 단독 모드는 목(4011)을 함께 띄운다.

```sh
pnpm setup
pnpm dev
pnpm check
```

- 화면층 `src/admin`은 react-admin 5.15.7과 같은 이름·props의 부품을 Astryx로 그린다. 화면은 `@/admin`만 가져오므로 react-admin 문서의 예제를 import만 바꿔 쓸 수 있다.
- 글 골든은 `src/resources/posts/`다. 목록(검색·상태 필터·정렬·페이지·일괄 삭제), 상세, 생성, 편집, 실행 취소할 수 있는 삭제를 제공한다. 작성자는 `users` 리소스를 참조해 이름으로 보인다. `src/resources/users/`는 사용자 목록·상세·생성·상태와 역할 수정·삭제를 제공한다. `src/resources/roles/`는 역할 목록·상세·생성·편집·삭제(시스템 역할은 삭제 없음)와 권한 고르기를, `src/resources/permissions/`는 권한 코드의 읽기 전용 목록·상세를 제공한다. `src/resources/audit-logs/`·`src/resources/files/`는 감사 로그(행위자·행위·대상·기간 필터, metadata)와 파일(소유자·크기, 내려받기 링크)의 읽기 전용 목록·상세다. 두 목록의 CSV 내보내기에는 metadata와 서명 URL(`meta`)이 들어가지 않는다.
- 언어는 ko(기본)와 en이다. 테마는 `@astryxdesign/theme-neutral`의 라이트·다크다.
- 완료 기준은 `pnpm check`다. `pnpm test:e2e`는 실제 목과 Chromium에서 인증·글·실시간·사용자·역할·감사 로그·파일·부품 E2E 26개를 실행한다.
- ai-template 저장소에서는 루트 `pnpm admin-e2e <fastapi|nestjs>`가 같은 E2E를 FastAPI·NestJS 전용 스택에서 실행한다. 새 프로젝트는 루트에서 `pnpm new <대상> --template nextjs-admin`(단독)이나 `pnpm new <대상> --api <fastapi|nestjs> --admin`(조합, `apps/admin`)으로 만든다.

[지침](AGENTS.md), [아키텍처](docs/architecture.md), [스택](docs/stack.md), [E2E 규칙](e2e/AGENTS.md)을 따른다.
