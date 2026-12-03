import {
  useCanAccessResources,
  useCreatePath,
  useGetResourceLabel,
  useLocaleState,
  useLocales,
  useLogout,
  useRedirect,
  useResourceDefinitions,
  useTranslate,
} from "ra-core";
import { useMemo } from "react";
import { useTheme } from "../core/useTheme";

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

const allowed = (canAccess: Record<string, boolean> | undefined, name: string) =>
  canAccess?.[name] === true;

/** ⌘K 명령 목록. 리소스는 `options.group`(사이드바와 같은 제목)으로, 나머지는 일반 그룹으로 묶는다. */
export function useCommandItems(): CommandItem[] {
  const translate = useTranslate();
  const redirect = useRedirect();
  const createPath = useCreatePath();
  const getResourceLabel = useGetResourceLabel();
  const resources = useResourceDefinitions();
  const logout = useLogout();
  const [theme, setTheme] = useTheme();
  const locales = useLocales();
  const [locale, setLocale] = useLocaleState();
  const names = Object.keys(resources);
  const lists = useCanAccessResources({
    action: "list",
    resources: names.filter((name) => resources[name]?.hasList),
  });
  const creates = useCanAccessResources({
    action: "create",
    resources: names.filter((name) => resources[name]?.hasCreate),
  });
  const general = translate("app.command.groups.general", { _: "General" });
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return useMemo(() => {
    const groupOf = (name: string) => {
      const group = resources[name]?.options?.group as string | undefined;
      return group ? translate(`menu.groups.${group}`, { _: group }) : general;
    };
    const items: CommandItem[] = [];
    for (const name of names) {
      const definition = resources[name];
      if (definition?.hasList && allowed(lists.canAccess, name)) {
        items.push({
          id: `list:${name}`,
          label: getResourceLabel(name, 2),
          group: groupOf(name),
          run: () => redirect(createPath({ resource: name, type: "list" })),
        });
      }
      if (definition?.hasCreate && allowed(creates.canAccess, name)) {
        items.push({
          id: `create:${name}`,
          label: translate("ra.page.create", { name: getResourceLabel(name, 1) }),
          group: groupOf(name),
          run: () => redirect(createPath({ resource: name, type: "create" })),
        });
      }
    }
    items.push({
      id: "theme",
      label: translate("ra.action.toggle_theme", { _: "Toggle Theme" }),
      group: general,
      run: () => setTheme(dark ? "light" : "dark"),
    });
    if (locales.length > 1) {
      for (const item of locales.filter((entry) => entry.locale !== locale)) {
        items.push({
          id: `locale:${item.locale}`,
          label: item.name,
          group: general,
          run: () => setLocale(item.locale),
        });
      }
    }
    items.push({
      id: "logout",
      label: translate("ra.auth.logout", { _: "Logout" }),
      group: general,
      run: () => logout(),
    });
    return items;
  }, [
    resources,
    lists.canAccess,
    creates.canAccess,
    locales,
    locale,
    dark,
    translate,
    redirect,
    createPath,
    logout,
    setTheme,
    setLocale,
    getResourceLabel,
  ]);
}
