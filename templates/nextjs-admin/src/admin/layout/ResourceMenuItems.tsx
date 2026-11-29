import { useResourceDefinitions } from "ra-core";
import { ResourceMenuItem } from "./ResourceMenuItem";

/** 목록이 있는 리소스마다 ResourceMenuItem을 선언 순서대로 그린다. */
export function ResourceMenuItems() {
  const resources = useResourceDefinitions();
  return Object.keys(resources)
    .filter((name) => resources[name]?.hasList)
    .map((name) => <ResourceMenuItem key={name} name={name} />);
}
