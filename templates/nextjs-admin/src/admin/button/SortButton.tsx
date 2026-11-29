import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { useListSortContext, useTranslate, useTranslateLabel } from "ra-core";
import type { ReactNode } from "react";

export interface SortButtonProps {
  className?: string;
  fields: string[];
  icon?: ReactNode;
  label?: string;
  resource?: string;
}

const inverseOrder = (order: string) => (order === "ASC" ? "DESC" : "ASC");

/** 정렬 필드를 고르는 메뉴. 지금 필드를 다시 고르면 방향을 바꾼다(react-admin과 같다). */
export function SortButton({
  className,
  fields,
  icon = <Icon icon="ra:sort" />,
  label = "ra.sort.sort_by",
  resource: resourceProp,
}: SortButtonProps) {
  const { resource: resourceFromContext, sort, setSort } = useListSortContext();
  const resource = resourceProp || resourceFromContext;
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const fieldLabel = translateLabel({ resource, source: sort.field });
  const buttonLabel = translate(label, {
    field: fieldLabel,
    field_lower_first:
      typeof fieldLabel === "string"
        ? fieldLabel.charAt(0).toLowerCase() + fieldLabel.slice(1)
        : undefined,
    order: translate(`ra.sort.${sort.order}`),
    _: label,
  });
  return (
    <DropdownMenu
      button={{ label: buttonLabel, variant: "ghost", icon, ...(className ? { className } : {}) }}
    >
      <DropdownMenuRadioGroup
        value={sort.field}
        onChange={(field) =>
          setSort({ field, order: field === sort.field ? inverseOrder(sort.order) : "ASC" })
        }
        label={buttonLabel}
      >
        {fields.map((field) => (
          <DropdownMenuRadioItem
            key={field}
            value={field}
            label={`${translateLabel({ resource, source: field })} ${translate(
              `ra.sort.${sort.field === field ? inverseOrder(sort.order) : "ASC"}`,
            )}`}
          />
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenu>
  );
}
