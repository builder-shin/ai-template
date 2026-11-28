---
name: add-component
description: src/admin 화면층 부품을 react-admin 5.15.7과 1:1로 더하거나 고칠 때 쓴다.
---

# 화면층 부품 추가

1. `docs/recipes/add-component.md`를 읽는다. 절차의 원본이며 이 skill과 다르면 레시피를 따른다.
2. `src/admin/parity/react-admin-5.15.7.json`에서 대상 이름을 확인한다.
3. 레시피의 `gh api` 명령으로 react-admin 소스와 문서를 읽고 `pnpm exec astryx component <Name>`으로 props를 확인한다.
4. 레시피 순서로 구현 → `src/admin/index.ts` 내보내기 → 문서 예제 테스트 → "MUI와 다른 점"을 맞춘다.
5. `pnpm exec vitest run src/admin`과 `pnpm check`를 통과시킨다.
