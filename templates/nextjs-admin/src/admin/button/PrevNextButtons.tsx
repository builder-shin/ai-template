import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Spinner } from "@astryxdesign/core/Spinner";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  usePrevNextController,
  useTranslate,
  type RaRecord,
  type UsePrevNextControllerProps,
} from "ra-core";
import { loadingPrimaryKey } from "../layout/keys";

export interface PrevNextButtonProps<
  RecordType extends RaRecord = RaRecord,
> extends UsePrevNextControllerProps<RecordType> {
  className?: string;
}

/** Show·Edit에서 앞·뒤 레코드로 가는 링크와 현재 위치(`3 / 10`)를 보인다. */
export function PrevNextButtons<RecordType extends RaRecord = RaRecord>(
  props: PrevNextButtonProps<RecordType>,
) {
  const { hasPrev, hasNext, prevPath, nextPath, index, total, error, isPending } =
    usePrevNextController<RecordType>(props);
  const translate = useTranslate();
  if (isPending) return <Spinner size="sm" aria-label={translate(loadingPrimaryKey)} />;
  if (error) return <Icon icon="error" color="error" size="sm" label={error.message} />;
  if (!hasPrev && !hasNext) return null;
  const previous = translate("ra.navigation.previous");
  const next = translate("ra.navigation.next");
  return (
    <HStack as="nav" className={props.className} gap={2} vAlign="center">
      <IconButton
        icon={<Icon icon="ra:prev" />}
        label={previous}
        size="sm"
        variant="ghost"
        {...(hasPrev && prevPath ? { href: prevPath } : { isDisabled: true })}
      />
      {typeof index === "number" && <Text>{`${index + 1} / ${total}`}</Text>}
      <IconButton
        icon={<Icon icon="ra:next" />}
        label={next}
        size="sm"
        variant="ghost"
        {...(hasNext && nextPath ? { href: nextPath } : { isDisabled: true })}
      />
    </HStack>
  );
}
