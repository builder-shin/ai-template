import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useAuthenticated, useDefaultTitle, useTranslate, type TitleComponent } from "ra-core";
import { Loading } from "./Loading";
import { Title } from "./Title";

export interface NotFoundProps {
  className?: string;
  /** CoreAdminUI가 넘긴다. 제목은 ra처럼 useDefaultTitle을 쓴다. */
  title?: TitleComponent;
}

export function NotFound({ className }: NotFoundProps) {
  const translate = useTranslate();
  const { isPending } = useAuthenticated();
  const title = useDefaultTitle();
  if (isPending) return <Loading />;
  return (
    <>
      <Title defaultTitle={title} />
      <EmptyState
        className={className}
        title={translate("ra.page.not_found")}
        description={`${translate("ra.message.not_found")}.`}
        actions={
          <Button label={translate("ra.action.back")} onClick={() => window.history.go(-1)} />
        }
      />
    </>
  );
}
