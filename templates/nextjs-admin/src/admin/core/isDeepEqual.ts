/**
 * lodash isEqual 대신 폼 값·쿼리(원시값·배열·객체·Date)만 깊게 비교한다.
 * lodash처럼 비교 중인 쌍을 다시 만나면(순환 참조, 예: RHF 오류의 DOM ref) 같다고 보고 멈춘다.
 */
export function isDeepEqual(a: unknown, b: unknown, seen = new Map<object, object>()): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (seen.get(a) === b) return true;
  seen.set(a, b);
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) =>
    isDeepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], seen),
  );
}
