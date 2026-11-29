import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  useGetResourceLabel,
  useResourceContext,
  useResourceDefinition,
  useTranslate,
} from "ra-core";
import { CreateButton } from "../button/CreateButton";

export interface EmptyProps {
  className?: string;
  hasCreate?: boolean;
  resource?: string;
}

/** 결과도 필터도 없는 목록 화면 */
export function Empty({ className, ...props }: EmptyProps) {
  const { hasCreate } = useResourceDefinition(props);
  const resource = useResourceContext(props);
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const name = translate(`resources.${resource}.forcedCaseName`, {
    smart_count: 0,
    _: resource ? getResourceLabel(resource, 0) : undefined,
  });
  return (
    <EmptyState
      className={className}
      title={translate("ra.page.empty", { name })}
      {...(hasCreate
        ? { description: translate("ra.page.invite"), actions: <CreateButton /> }
        : {})}
    />
  );
}
