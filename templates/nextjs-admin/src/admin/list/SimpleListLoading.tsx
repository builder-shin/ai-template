import { Avatar } from "@astryxdesign/core/Avatar";
import { List, ListItem } from "@astryxdesign/core/List";
import { useTimeout } from "ra-core";
import { Placeholder } from "./Placeholder";

export interface SimpleListLoadingProps {
  className?: string;
  hasLeftAvatarOrIcon?: boolean;
  hasRightAvatarOrIcon?: boolean;
  hasSecondaryText?: boolean;
  hasTertiaryText?: boolean;
  nbFakeLines?: number;
}

/** 1초가 지나도 읽는 중이면 nbFakeLines개의 빈 행을 보인다. */
export function SimpleListLoading({
  className,
  hasLeftAvatarOrIcon,
  hasRightAvatarOrIcon,
  hasSecondaryText,
  hasTertiaryText,
  nbFakeLines = 5,
}: SimpleListLoadingProps) {
  const oneSecondHasPassed = useTimeout(1000);
  if (!oneSecondHasPassed) return null;
  return (
    <List {...(className ? { className } : {})}>
      {Array.from({ length: nbFakeLines }, (_, key) => (
        <ListItem
          key={key}
          label={<Placeholder />}
          description={hasSecondaryText ? <Placeholder /> : undefined}
          startContent={hasLeftAvatarOrIcon ? <Avatar name="" tooltip={false} /> : undefined}
          endContent={
            hasTertiaryText || hasRightAvatarOrIcon ? (
              <>
                {hasTertiaryText && <Placeholder />}
                {hasRightAvatarOrIcon && <Avatar name="" tooltip={false} />}
              </>
            ) : undefined
          }
        />
      ))}
    </List>
  );
}
