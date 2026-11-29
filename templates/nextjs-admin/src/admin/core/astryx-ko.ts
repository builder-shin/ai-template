// Astryx ko-KR 카탈로그에 아직 없는 List 순서 바꾸기 문구(M2 Task 15 열 선택기). 영어 키와 같다.
export const listReorderKo: Record<string, string> = {
  "@astryx.list.reorderHandle": "{label} 순서 바꾸기",
  "@astryx.list.reorderHandleAt": "{position, number}번째 항목 순서 바꾸기",
  "@astryx.list.reorderHandleVerb": "순서 바꾸기",
  "@astryx.list.reorderCancelled":
    "순서 바꾸기 취소, {total, number}개 중 {position, number}번째로 돌아감",
  "@astryx.list.reorderDone": "완료",
  "@astryx.list.reorderDropped": "놓음, {total, number}개 중 {position, number}번째",
  "@astryx.list.reorderHint":
    "끌어서 옮기거나, Space나 Enter를 누른 뒤 화살표 키로 한 칸씩 옮깁니다. 끝나면 Escape를 누릅니다.",
  "@astryx.list.reorderItemAt": "{position, number}번째 항목",
  "@astryx.list.reorderModeDone": "완료, {label}은(는) {total, number}개 중 {position, number}번째",
  "@astryx.list.reorderMoveDown": "아래로 이동",
  "@astryx.list.reorderMoveUp": "위로 이동",
  "@astryx.list.reorderPickedUp": "집음, {total, number}개 중 {position, number}번째.",
  "@astryx.list.reorderPlace":
    "{label}, {total, number}개 중 {position, number}번째, {previous} 다음, {next} 앞",
  "@astryx.list.reorderPlaceEnd":
    "{label}, {total, number}개 중 {position, number}번째, {previous} 다음, 맨 끝",
  "@astryx.list.reorderPlaceTop":
    "{label}, {total, number}개 중 {position, number}번째, 맨 위, {next} 앞",
  "@astryx.list.reorderRefused": "{label} 너머로 옮길 수 없음",
};
