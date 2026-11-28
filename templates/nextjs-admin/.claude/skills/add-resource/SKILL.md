---
name: add-resource
description: 계약에 있는 리소스의 선언·화면·등록·문구를 골든 posts에서 만들 때 쓴다.
---

# 리소스 추가

1. `docs/recipes/add-resource.md`를 읽는다. 절차의 원본이며 이 skill과 다르면 레시피를 따른다.
2. 계약에 리소스가 없으면 `docs/recipes/change-contract.md`로 넓히고 `pnpm gen`한다.
3. `pnpm gen:resource <복수형 이름>`을 실행하고 출력한 고칠 곳을 확인한다.
4. 레시피 순서로 선언 권한 → 화면 필드 → ko/en → 테스트·E2E를 맞춘다.
5. 개발 서버를 종료하고 3101·4111을 비운 뒤 `pnpm fix`, `pnpm check`, `pnpm build`, `pnpm test:e2e`를 순서대로 통과시킨다.
