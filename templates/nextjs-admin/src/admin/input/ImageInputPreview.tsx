import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { useEffect, type ComponentType, type ReactNode } from "react";
import { IconButtonWithTooltip } from "../button/IconButtonWithTooltip";

export interface ImageInputPreviewProps {
  children: ReactNode;
  className?: string | undefined;
  onRemove: () => void;
  file: any; // 사유: react-admin FileInputPreviewProps.file과 같이 값 항목(rawFile·src·title 또는 레코드)을 그대로 받는다
  /** MUI SvgIcon 대신 아이콘 컴포넌트를 받는다. 기본은 `ra:remove`다. */
  removeIcon?: ComponentType | undefined;
}

/** react-admin 내부 FileInputPreview(공개 이름 ImageInputPreview): 지우기 버튼과 미리보기 한 칸. */
export function ImageInputPreview(props: ImageInputPreviewProps) {
  const { children, className, onRemove, file, removeIcon: RemoveIcon } = props;

  useEffect(
    () => () => {
      const preview = file.rawFile ? file.rawFile.preview : file.preview;
      if (preview) window.URL.revokeObjectURL(preview);
    },
    [file],
  );

  return (
    <HStack gap={1} vAlign="start" className={className ?? ""}>
      <IconButtonWithTooltip
        label="ra.action.delete"
        size="small"
        onClick={onRemove}
        className="RaFileInputPreview-removeButton"
      >
        {RemoveIcon ? <RemoveIcon /> : <Icon icon="ra:remove" />}
      </IconButtonWithTooltip>
      {children}
    </HStack>
  );
}
