import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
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
      icon={<Icon icon={dark ? "ra:lightMode" : "ra:darkMode"} />}
      onClick={() => setTheme(dark ? "light" : "dark")}
    />
  );
}
