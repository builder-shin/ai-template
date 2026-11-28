import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@astryxdesign/core/DropdownMenu";
import { useLocaleState, useLocales, type Locale } from "ra-core";
import type { ReactNode } from "react";

export interface LocalesMenuButtonProps {
  icon?: ReactNode;
  languages?: Locale[];
}

/** 로케일을 고르면 ra-core store의 locale이 바뀐다(D3). */
export function LocalesMenuButton({ icon, languages }: LocalesMenuButtonProps) {
  const locales = useLocales(languages ? { locales: languages } : undefined);
  const [locale, setLocale] = useLocaleState();
  const name = locales.find((item) => item.locale === locale)?.name ?? "";
  return (
    <DropdownMenu button={{ label: name, variant: "ghost", ...(icon ? { icon } : {}) }}>
      <DropdownMenuRadioGroup value={locale} onChange={setLocale} label={name}>
        {locales.map((item) => (
          <DropdownMenuRadioItem key={item.locale} value={item.locale} label={item.name} />
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenu>
  );
}
