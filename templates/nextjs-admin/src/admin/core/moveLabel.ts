import type { TranslateFunction } from "ra-core";

/**
 * ra에는 없는 위·아래 버튼의 이름. 항목끼리, 그리고 Astryx 순서 바꾸기 안내 버튼과 겹치지 않게
 * 열 이름을 넣는다. 말 순서를 언어마다 바꾸도록 문구 하나다. 카탈로그에 `ra.action.move_up_with_name`
 * (`move_down_with_name`)을 두면 그것을 쓰고, 없으면 `ra.action.move_up` 뒤에 괄호로 이름을 붙인다.
 */
export const moveLabel = (translate: TranslateFunction, direction: "up" | "down", name: string) =>
  translate(`ra.action.move_${direction}_with_name`, {
    name,
    _: `${translate(`ra.action.move_${direction}`)} (%{name})`,
  });
