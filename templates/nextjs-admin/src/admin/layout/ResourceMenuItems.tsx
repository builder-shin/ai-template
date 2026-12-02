import { SideNavSection } from "@astryxdesign/core/SideNav";
import { useCanAccessResources, useResourceDefinitions, useTranslate } from "ra-core";
import { ResourceMenuItem } from "./ResourceMenuItem";

/** 목록이 있는 리소스를 `options.group`으로 묶는다. 그룹은 처음 나온 순서이고, 접근할 수 있는 항목이 없는 그룹은 뺀다. */
export function useResourceMenuGroups() {
  const resources = useResourceDefinitions();
  const names = Object.keys(resources).filter((name) => resources[name]?.hasList);
  const { canAccess } = useCanAccessResources({ action: "list", resources: names });
  const ungrouped: string[] = [];
  const groups = new Map<string, string[]>();
  for (const name of names) {
    const group = resources[name]?.options?.group as string | undefined;
    if (!group) ungrouped.push(name);
    else if (canAccess?.[name] === true) groups.set(group, [...(groups.get(group) ?? []), name]);
  }
  return { ungrouped, groups: [...groups] };
}

/** 그룹마다 제목 있는 섹션. 그룹 제목은 `menu.groups.<group>`이다. */
export function ResourceMenuGroups() {
  const translate = useTranslate();
  return useResourceMenuGroups().groups.map(([group, names]) => (
    <SideNavSection key={group} title={translate(`menu.groups.${group}`, { _: group })}>
      {names.map((name) => (
        <ResourceMenuItem key={name} name={name} />
      ))}
    </SideNavSection>
  ));
}

/** 목록이 있는 리소스마다 ResourceMenuItem을 선언 순서대로 그린다. 그룹 있는 리소스는 그룹 섹션으로 묶는다. */
export function ResourceMenuItems() {
  const { ungrouped } = useResourceMenuGroups();
  return (
    <>
      {ungrouped.map((name) => (
        <ResourceMenuItem key={name} name={name} />
      ))}
      <ResourceMenuGroups />
    </>
  );
}
