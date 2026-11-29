import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { useTimeout, useTranslate } from "ra-core";
import { loadingPrimaryKey } from "./keys";

export interface LinearProgressProps {
  className?: string;
  timeout?: number;
}

/** timeout(기본 1000ms)이 지나야 불확정 진행 막대를 보인다. */
export function LinearProgress({ className, timeout = 1000 }: LinearProgressProps) {
  const translate = useTranslate();
  const oneSecondHasPassed = useTimeout(timeout);
  return oneSecondHasPassed ? (
    <ProgressBar
      label={translate(loadingPrimaryKey)}
      isLabelHidden
      isIndeterminate
      className={className ?? ""}
    />
  ) : null;
}
