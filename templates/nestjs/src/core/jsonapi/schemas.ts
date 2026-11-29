import { z } from "zod";

export interface RegisteredComponent {
  readonly name: string;
  readonly schema: z.ZodType;
  readonly discriminator?: { propertyName: string; mapping: Record<string, string> };
}
const registry = new Map<string, RegisteredComponent>();
export function registerComponent<T extends z.ZodType>(
  name: string,
  schema: T,
  options?: Pick<RegisteredComponent, "discriminator">,
): T {
  if (registry.has(name)) throw new Error(`컴포넌트 이름이 중복된다: ${name}`);
  registry.set(name, { name, schema, ...options });
  return schema;
}
export function components(): ReadonlyMap<string, RegisteredComponent> {
  return new Map(registry);
}

const loneSurrogate = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u;
export function hasLoneSurrogate(value: string): boolean {
  return loneSurrogate.test(value);
}
const EDGE_WHITESPACE = /^\p{White_Space}+|\p{White_Space}+$/gu;
/** trim이면 검증 전에 앞뒤 공백(Unicode White_Space)을 지운다. 목의 NORMALIZED_ATTRIBUTES와 같다. */
function baseString(trim = false): z.ZodString {
  return trim ? z.string().overwrite((value) => value.replace(EDGE_WHITESPACE, "")) : z.string();
}
export function codePointString(
  options: { min?: number; max?: number; trim?: boolean } = {},
): z.ZodString {
  return baseString(options.trim)
    .check((ctx) => {
      const value = ctx.value;
      if ((options.min !== undefined || options.max !== undefined) && hasLoneSurrogate(value)) {
        ctx.issues.push({ code: "invalid_format", format: "unicode", input: value });
        return;
      }
      const length = Array.from(value).length;
      if (options.min !== undefined && length < options.min)
        ctx.issues.push({
          code: "too_small",
          origin: "string",
          minimum: options.min,
          inclusive: true,
          input: value,
        });
      if (options.max !== undefined && length > options.max)
        ctx.issues.push({
          code: "too_big",
          origin: "string",
          maximum: options.max,
          inclusive: true,
          input: value,
        });
    })
    .meta({
      ...(options.min === undefined ? {} : { minLength: options.min }),
      ...(options.max === undefined ? {} : { maxLength: options.max }),
    });
}
/** 비밀번호: 코드 포인트 8~128자. 짝 없는 서로게이트도 그대로 받아 해시에 넘긴다. */
export const passwordString = z
  .string()
  .check((ctx) => {
    const length = Array.from(ctx.value).length;
    if (length < 8)
      ctx.issues.push({
        code: "too_small",
        origin: "string",
        minimum: 8,
        inclusive: true,
        input: ctx.value,
      });
    if (length > 128)
      ctx.issues.push({
        code: "too_big",
        origin: "string",
        maximum: 128,
        inclusive: true,
        input: ctx.value,
      });
  })
  .meta({ minLength: 8, maxLength: 128 });
export function jsonInteger(options: {
  min?: number;
  max?: number;
  format: "int32" | "int64";
}): z.ZodNumber {
  let schema = z.number().check((ctx) => {
    if (!Number.isInteger(ctx.value))
      ctx.issues.push({ code: "invalid_type", expected: "int", input: ctx.value });
  });
  if (options.min !== undefined) schema = schema.min(options.min);
  if (options.max !== undefined) schema = schema.max(options.max);
  return schema.meta({ type: "integer", format: options.format });
}
function formattedString(
  format: string,
  valid: (value: string) => boolean,
  trim = false,
): z.ZodString {
  return baseString(trim)
    .check((ctx) => {
      if (hasLoneSurrogate(ctx.value) || !valid(ctx.value))
        ctx.issues.push({ code: "invalid_format", format, input: ctx.value });
    })
    .meta({ format });
}
export function emailString(options: { trim?: boolean } = {}): z.ZodString {
  return formattedString("email", (value) => z.regexes.email.test(value), options.trim);
}
export function uuidString(): z.ZodString {
  return formattedString("uuid", (value) => z.regexes.uuid().test(value));
}
export const ID_LIST_PROBLEM = "Input should be a comma-separated list of 1 to 100 ids";
/** filter[id]: 쉼표로 나눈 id 1~100개. 개수는 중복을 없애기 전에 센다. */
export function idList(item: z.ZodType<string>) {
  return z.string().transform((raw, ctx) => {
    const items = raw.split(",");
    if (items.length > 100 || !items.every((one) => one && item.safeParse(one).success)) {
      ctx.issues.push({ code: "custom", message: ID_LIST_PROBLEM, input: raw });
      return z.NEVER;
    }
    return [...new Set(items)];
  });
}
export function dateTimeString(): z.ZodString {
  return formattedString("date-time", (value) => {
    const match =
      /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|[+-](\d{2}):(\d{2}))$/.exec(
        value,
      );
    if (!match) return false;
    const [, year, month, day, hour, minute, second, offsetHour = "0", offsetMinute = "0"] = match;
    const y = Number(year),
      m = Number(month),
      d = Number(day);
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return (
      m >= 1 &&
      m <= 12 &&
      d >= 1 &&
      d <= (days[m - 1] ?? 0) &&
      Number(hour) < 24 &&
      Number(minute) < 60 &&
      Number(second) < 60 &&
      Number(offsetHour) < 24 &&
      Number(offsetMinute) < 60
    );
  });
}
