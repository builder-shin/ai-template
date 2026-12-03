import { generateResource } from "./gen-resource/generate";
import { GenerateError } from "./generator/names";

const [name, ...args] = process.argv.slice(2);
try {
  if (!name || (args.length > 0 && (args.length !== 2 || args[0] !== "--singular")))
    throw new GenerateError(
      "pnpm gen:resource <복수형 이름> [--singular <끝 단어의 단수형>]으로 실행한다.",
    );
  const result = await generateResource(process.cwd(), name, args[1]);
  console.log(
    `만들었다: ${result.names.kebab} (${result.names.pascal}), 단수형 ${result.names.one} (${result.names.pascalOne})`,
  );
  console.log(result.paths.map((path) => `- ${path}`).join("\n"));
  console.log("\n골든 리소스와 계약이 표시한 고칠 곳:");
  console.log(result.review.map((item) => `- ${item}`).join("\n"));
  console.log(`
다음을 새 리소스에 맞게 고친다.
- resource.ts: 계약에서 만든 정렬·필터·관계·쓰기 필드·권한을 검토한다. 빠진 권한 키는 canAccess가 거부한다.
- 화면: 골든 posts의 필드·입력·선택지(상태 color 포함)를 계약 속성으로 바꾸고 계약에 없는 화면은 index.tsx와 함께 지운다.
- index.tsx: 메뉴 아이콘(resourceIcons)과 그룹(options.group, 제목 menu.groups.<그룹>)을 고른다.
- messages/ko.json·en.json: resources.${name}의 이름·설명(description)·필드 문구를 고친다.
- 테스트: 새 화면의 렌더·권한·저장 테스트와 E2E를 더한다.
- 끝나면 pnpm check, pnpm build, pnpm test:e2e로 확인한다.`);
} catch (error) {
  if (!(error instanceof GenerateError)) throw error;
  console.error(`gen:resource: ${error.message}`);
  process.exitCode = 1;
}
