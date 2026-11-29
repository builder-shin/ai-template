import { Heading } from "@astryxdesign/core/Heading";

export interface TitlePortalProps {
  className?: string;
}

/** Title이 제목을 그려 넣는 자리 */
export function TitlePortal({ className }: TitlePortalProps) {
  return (
    <Heading level={6} id="react-admin-title" className={className} maxLines={1}>
      {null}
    </Heading>
  );
}
