import { useListContext, useResourceContext, useResourceDefinition, type Exporter } from "ra-core";
import type { ReactElement } from "react";
import { CreateButton } from "../button/CreateButton";
import { ExportButton } from "../button/ExportButton";
import { TopToolbar } from "../layout/TopToolbar";
import { ColumnsButton } from "./datatable/ColumnsButton";

export interface ListActionsProps {
  className?: string;
  exporter?: Exporter | boolean;
  /** react-admin처럼 받기만 한다. 필터는 도구 줄의 칩(FilterForm)이 맡는다. */
  filters?: ReactElement;
  hasCreate?: boolean;
  resource?: string;
}

/** 생성 화면이 있으면 CreateButton, exporter가 false가 아니면 ExportButton, 오른쪽 끝에 열 보기 ColumnsButton */
export function ListActions(props: ListActionsProps) {
  const { className } = props;
  const { exporter } = useListContext();
  const resource = useResourceContext(props);
  const { hasCreate } = useResourceDefinition(props);
  return (
    <TopToolbar className={className}>
      {hasCreate && <CreateButton />}
      {exporter !== false && <ExportButton {...(resource ? { resource } : {})} />}
      <ColumnsButton {...(resource ? { resource } : {})} />
    </TopToolbar>
  );
}
