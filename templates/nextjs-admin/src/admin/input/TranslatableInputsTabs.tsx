import { TabList } from "@astryxdesign/core/TabList";
import { useTranslatableContext } from "ra-core";
import { TranslatableInputsTab } from "./TranslatableInputsTab";

export interface TranslatableInputsTabsProps {
  groupKey?: string;
}

/** TranslatableInputs의 기본 로케일 선택기. 로케일마다 탭 하나다. */
export function TranslatableInputsTabs({ groupKey }: TranslatableInputsTabsProps) {
  const { locales, selectLocale, selectedLocale } = useTranslatableContext();
  return (
    <TabList role="tablist" value={selectedLocale} onChange={selectLocale} hasDivider>
      {locales.map((locale) => (
        <TranslatableInputsTab
          key={locale}
          value={locale}
          locale={locale}
          {...(groupKey ? { groupKey } : {})}
        />
      ))}
    </TabList>
  );
}
