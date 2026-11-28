import { Spinner } from "@astryxdesign/core/Spinner";
import { useLoading, useTranslate } from "ra-core";
import { RefreshIconButton, type RefreshIconButtonProps } from "../button/RefreshIconButton";
import { loadingPrimaryKey } from "./keys";

export interface LoadingIndicatorProps extends Pick<RefreshIconButtonProps, "onClick"> {
  className?: string;
}

/** 요청이 하나라도 진행 중이면 스피너, 아니면 새로고침 버튼이다. */
export function LoadingIndicator({ className, onClick }: LoadingIndicatorProps) {
  const loading = useLoading();
  const translate = useTranslate();
  return loading ? (
    <Spinner aria-label={translate(loadingPrimaryKey)} />
  ) : (
    <RefreshIconButton {...(className ? { className } : {})} {...(onClick ? { onClick } : {})} />
  );
}
