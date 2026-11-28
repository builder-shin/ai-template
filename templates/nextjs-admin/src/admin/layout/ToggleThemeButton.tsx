import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { useTranslate } from "ra-core";
import { useTheme } from "../core/useTheme";

export interface ToggleThemeButtonProps {
  className?: string;
}

const prefersDark = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;

/** 라이트·다크를 바꾼다. Astryx 테마는 둘 다 가지므로 항상 보인다(D6). */
export function ToggleThemeButton({ className }: ToggleThemeButtonProps) {
  const translate = useTranslate();
  const [theme, setTheme] = useTheme();
  const dark = theme === "dark" || (theme === "system" && prefersDark());
  const label = translate("ra.action.toggle_theme", { _: "Toggle Theme" });
  return (
    <IconButton
      className={className}
      label={label}
      tooltip={label}
      variant="ghost"
      // shortcut: 설치된 아이콘 세트가 없어 글리프를 쓴다. 아이콘 세트를 들이면 sun/moon으로 바꾼다.
      icon={<Text aria-hidden>{dark ? "☀" : "☾"}</Text>}
      onClick={() => setTheme(dark ? "light" : "dark")}
    />
  );
}
