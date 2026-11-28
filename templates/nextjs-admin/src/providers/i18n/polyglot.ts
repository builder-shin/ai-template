import englishMessages from "ra-language-english";
import { mergeTranslations, type I18nProvider } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import appEn from "../../../messages/en.json";
import appKo from "../../../messages/ko.json";
import sharedEn from "../../../messages/shared/en.json";
import sharedKo from "../../../messages/shared/ko.json";
import { raAdmin } from "./ra-admin";
import { raKorean } from "./ra-ko";
import { raTiptap } from "./ra-tiptap";

export function icuToPolyglot<T>(catalog: T): T {
  if (typeof catalog === "string") return catalog.replace(/\{(\w+)\}/g, "%{$1}") as T;
  if (catalog && typeof catalog === "object")
    return Object.fromEntries(
      Object.entries(catalog).map(([key, value]) => [key, icuToPolyglot(value)]),
    ) as T;
  return catalog;
}

export const locales = [
  { locale: "ko", name: "한국어" },
  { locale: "en", name: "English" },
] as const;

const shared = { ko: sharedKo, en: sharedEn };
const app = { ko: appKo, en: appEn };

export function createI18nProvider(): I18nProvider {
  return polyglotI18nProvider(
    (locale) => {
      const key = locale === "en" ? "en" : "ko";
      return mergeTranslations(
        key === "en" ? englishMessages : raKorean,
        raTiptap[key],
        raAdmin[key],
        icuToPolyglot(shared[key]),
        app[key],
      );
    },
    "ko",
    [...locales],
  );
}
