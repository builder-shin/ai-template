import { VStack } from "@astryxdesign/core/Stack";
import { TranslatableContextProvider, useTranslatable, type UseTranslatableOptions } from "ra-core";
import type { ReactElement, ReactNode } from "react";
import { TranslatableInputsTabContent } from "./TranslatableInputsTabContent";
import { TranslatableInputsTabs } from "./TranslatableInputsTabs";

export interface TranslatableInputsProps extends UseTranslatableOptions {
  className?: string;
  selector?: ReactElement;
  children: ReactNode;
  /** react-admin과 같이 받지만 Astryx 스택은 이미 너비를 채우므로 쓰지 않는다. */
  fullWidth?: boolean;
  groupKey?: string;
}

/** 로케일마다 탭을 두고 자식 입력을 `<source>.<locale>`로 고친다. */
export function TranslatableInputs(props: TranslatableInputsProps) {
  const {
    className,
    defaultLocale,
    locales,
    groupKey = "",
    selector = <TranslatableInputsTabs groupKey={groupKey} />,
    children,
  } = props;
  const context = useTranslatable({ ...(defaultLocale ? { defaultLocale } : {}), locales });
  return (
    <VStack gap={1} className={className ?? ""}>
      <TranslatableContextProvider value={context}>
        {selector}
        {locales.map((locale) => (
          <TranslatableInputsTabContent key={locale} locale={locale} groupKey={groupKey}>
            {children}
          </TranslatableInputsTabContent>
        ))}
      </TranslatableContextProvider>
    </VStack>
  );
}
