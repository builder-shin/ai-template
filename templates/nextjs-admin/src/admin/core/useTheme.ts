import { createContext, useContext } from "react";
import { useStore } from "ra-core";

export type ThemeType = "light" | "dark" | "system";

/** Admin의 defaultTheme. store에 값이 없을 때 useTheme가 쓴다. */
export const DefaultThemeContext = createContext<"light" | "dark" | undefined>(undefined);

/** react-admin useTheme. 값은 store 키 theme이고, 없으면 defaultTheme, 그것도 없으면 system이다(D6). */
export const useTheme = (type?: ThemeType) => {
  const defaultTheme = useContext(DefaultThemeContext);
  return useStore<ThemeType>("theme", type ?? defaultTheme ?? "system");
};
