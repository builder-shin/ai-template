import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  fetchRelatedRecords,
  useDataProvider,
  useListContext,
  useNotify,
  useTranslate,
  type Exporter,
} from "ra-core";
import type { MouseEvent, ReactNode } from "react";

export interface ExportButtonProps {
  className?: string;
  exporter?: Exporter;
  icon?: ReactNode;
  label?: string;
  maxResults?: number;
  meta?: unknown;
  onClick?: (event: MouseEvent) => void;
  resource?: string;
}

export function ExportButton({
  className,
  exporter: customExporter,
  icon = <Icon icon="ra:export" />,
  label = "ra.action.export",
  maxResults = 1000,
  meta,
  onClick,
}: ExportButtonProps) {
  const {
    filter,
    filterValues,
    resource,
    sort,
    exporter: exporterFromContext,
    total,
    getData,
  } = useListContext();
  const exporter = customExporter || exporterFromContext;
  const dataProvider = useDataProvider();
  const notify = useNotify();
  const translate = useTranslate();
  const handleClick = (event: MouseEvent) => {
    const fetchData = getData
      ? getData({ maxResults, meta })
      : dataProvider
          .getList(resource, {
            sort,
            filter: filter ? { ...filterValues, ...filter } : filterValues,
            pagination: { page: 1, perPage: maxResults },
            meta,
          })
          .then(({ data }) => data);
    Promise.resolve(fetchData)
      .then(
        (data) =>
          exporter && exporter(data, fetchRelatedRecords(dataProvider), dataProvider, resource),
      )
      .catch((error: unknown) => {
        console.error(error);
        notify("ra.notification.http_error", { type: "error" });
      });
    onClick?.(event);
  };

  return (
    <Button
      className={className}
      icon={icon}
      isDisabled={total === 0}
      label={translate(label, { _: label })}
      onClick={handleClick}
      variant="ghost"
    />
  );
}
