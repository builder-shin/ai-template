import englishMessages from "ra-language-english";
import { describe, expect, it } from "vitest";
import sharedEn from "../../../messages/shared/en.json";
import sharedKo from "../../../messages/shared/ko.json";
import { createI18nProvider, icuToPolyglot, locales } from "./polyglot";
import { raAdmin } from "./ra-admin";
import { raKorean } from "./ra-ko";
import { raTiptap } from "./ra-tiptap";

function flatten(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") return { [prefix]: value };
  return Object.fromEntries(
    Object.entries(value as object).flatMap(([key, child]) =>
      Object.entries(flatten(child, prefix ? `${prefix}.${key}` : key)),
    ),
  );
}

const en = flatten(englishMessages);
const ko = flatten(raKorean);
const vars = (text: string) =>
  [...new Set([...text.matchAll(/%\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe("i18nProvider", () => {
  it("한국어 ra 카탈로그는 ra-language-english와 키가 같다", () => {
    expect(Object.keys(ko).sort()).toEqual(Object.keys(en).sort());
  });

  it("한국어 ra 문구는 영어와 %{변수}를 영어에 있는 것만 쓰고 복수형 구분이 없다", () => {
    for (const key of Object.keys(en)) {
      const english = en[key] ?? "";
      const korean = ko[key] ?? "";
      for (const name of vars(korean)) expect(vars(english), key).toContain(name);
      expect(korean, key).not.toContain("||||");
    }
  });

  it("tiptap ko·en 키가 같고 두 로케일에 합친다", async () => {
    expect(Object.keys(flatten(raTiptap.ko)).sort()).toEqual(
      Object.keys(flatten(raTiptap.en)).sort(),
    );
    const provider = createI18nProvider();
    expect(provider.translate("ra.tiptap.bold")).toBe("굵게");
    await provider.changeLocale("en");
    expect(provider.translate("ra.tiptap.bold")).toBe("Bold");
  });

  it("화면층의 ra에 없는 문구는 ko·en 키가 같고 두 로케일에 합친다", async () => {
    expect(Object.keys(flatten(raAdmin.ko)).sort()).toEqual(
      Object.keys(flatten(raAdmin.en)).sort(),
    );
    for (const key of Object.keys(flatten(raAdmin.en))) expect(en[key], key).toBeUndefined();
    const provider = createI18nProvider();
    expect(provider.translate("ra.action.move_up_with_name", { name: "제목" })).toBe(
      "위로 이동 (제목)",
    );
    expect(provider.translate("ra.configurable.customize_with_name", { name: "폼" })).toBe(
      "사용자 지정 (폼)",
    );
    await provider.changeLocale("en");
    expect(provider.translate("ra.action.move_down_with_name", { name: "Title" })).toBe(
      "Move down (Title)",
    );
  });

  it("공유 ICU 문구를 polyglot 변수로 바꾸면 중괄호가 남지 않는다", () => {
    for (const catalog of [sharedKo, sharedEn])
      for (const [key, value] of Object.entries(flatten(icuToPolyglot(catalog))))
        expect(value.replace(/%\{\w+\}/g, ""), key).not.toMatch(/[{}]/);
  });

  it("기본 언어는 ko이고 ko·en만 고른다", () => {
    const provider = createI18nProvider();
    expect(provider.getLocale()).toBe("ko");
    expect(provider.getLocales?.()).toEqual(locales);
  });

  it("앱 문구가 ra 기본 문구를 덮고 공유 에러 문구를 변수와 함께 번역한다", async () => {
    const provider = createI18nProvider();
    expect(provider.translate("ra.auth.username")).toBe("이메일");
    expect(provider.translate("errors.validation.too_short", { min: 3 })).toBe(
      "3자 이상 입력하세요.",
    );
    await provider.changeLocale("en");
    expect(provider.translate("ra.auth.username")).toBe("Email");
  });
});
