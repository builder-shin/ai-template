# 화면층 부품 추가

`src/admin`의 부품을 react-admin 5.15.7과 1:1로 더하거나 고칠 때의 절차다. 이름·props·기본값·자식 조합·동작은 react-admin을 따른다.

## 순서

1. 대상을 정한다. `src/admin/parity/react-admin-5.15.7.json`의 `components`·`hooks`·`exports`에 이름이 있는지 본다. `excluded`에 있으면 만들지 않는다. 목록에 없는 이름은 앱 부품이므로 `src/resources`에 둔다. 예외는 여러 리소스가 함께 쓰는 shadcn 모양 부품(`RowActions`·`FilterChip`·`StatusField`·`resourceIcons`·`SidebarUserCard`·`CommandMenu`)이다. 이들은 `src/admin`에 두고 "react-admin에 없는 이름이다" 주석을 달며, 문구는 `app.*` 키에 `_` 기본값을 준다.
2. 원본을 읽는다. 저장하지 말고 출력만 본다.
   - 소스: `gh api 'repos/marmelab/react-admin/contents/packages/ra-ui-materialui/src/<경로>?ref=v5.15.7' -H 'Accept: application/vnd.github.raw'`
   - 문서: `gh api 'repos/marmelab/react-admin/contents/docs/<Name>.md?ref=v5.15.7' -H 'Accept: application/vnd.github.raw'`
3. 그릴 Astryx 부품의 props를 `pnpm exec astryx component <Name>`으로 확인한다. 추측하지 않는다. 동작은 ra-core hook(`useInput`, `useListContext` 등)이 맡고 Astryx는 그리기만 한다.
4. 구현한다. MUI 전용 props(`sx`, MUI 테마)는 받지 않고 `className`을 받는다. 원시 `div`·`span`·`section`, `style`, CSS, 색·px를 쓰지 않는다. 번역 키는 `ra.*`를 쓰고 새 키의 한국어는 `src/providers/i18n/ra-ko.ts`에 더한다. `src/admin`은 앱 코드를 가져오지 않는다.
5. 진입점에서 낸다. `src/admin/index.ts`에서 이름과 `<Name>Props` 타입을 낸다.
6. 테스트한다. react-admin 문서의 예제를 import만 `@/admin`으로 바꿔 `"<Name> 문서 예제"`로 시작하는 jsdom 렌더 테스트로 둔다. 테스트는 `scripts/test/admin-render.tsx`의 `renderAdmin`·`testTheme`을 상대 경로로 가져온다.
7. 다른 점을 적는다. react-admin과 다르게 그린 것은 [아키텍처](../architecture.md#mui와-다른-점)의 "MUI와 다른 점" 표에 더한다. 기본 모양(제목 자리·사이드바·필터 칩·표 상자·페이지 이동·폼 틀)은 [shadcn 모양 기본값](../architecture.md#shadcn-모양-기본값2026-12)을 따르고, 바꾸면 그 표를 고친다. 한 종류의 부품 모양(색·모서리·간격)은 부품 코드가 아니라 테마 `slate`(`pnpm exec astryx experimental theme editor set slate … --on <부품>`)로 바꾼다.

## 확인

```sh
pnpm exec vitest run src/admin
pnpm check
```
