import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useBulkExport, useResourceContext, useTranslate, type Exporter } from "ra-core";
import type { MouseEvent, ReactNode } from "react";

export interface BulkExportButtonProps {
  className?: string;
  exporter?: Exporter;
  icon?: ReactNode;
  label?: string;
  meta?: unknown;
  onClick?: (event: MouseEvent) => void;
  resource?: string;
}

/** ExportButton과 같되 선택한 레코드만 getMany로 받아 내보낸다. */
export function BulkExportButton({
  className,
  exporter,
  icon = <Icon icon="ra:export" />,
  label = "ra.action.export",
  meta,
  onClick,
  ...props
}: BulkExportButtonProps) {
  const resource = useResourceContext(props);
  const bulkExport = useBulkExport({
    ...(exporter ? { exporter } : {}),
    ...(resource ? { resource } : {}),
    meta,
  });
  const translate = useTranslate();
  return (
    <Button
      className={className}
      icon={icon}
      label={translate(label, { _: label })}
      onClick={(event) => {
        bulkExport();
        onClick?.(event);
      }}
      variant="ghost"
    />
  );
}
