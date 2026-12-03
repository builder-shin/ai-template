import { Heading } from "@astryxdesign/core/Heading";

export interface TitlePortalProps {
  className?: string;
}

/** Title이 제목을 그려 넣는 자리. 본문 맨 위 페이지 머리의 큰 제목이다. */
export function TitlePortal({ className }: TitlePortalProps) {
  return (
    <Heading level={1} weight="bold" id="react-admin-title" className={className} maxLines={1}>
      {null}
    </Heading>
  );
}
