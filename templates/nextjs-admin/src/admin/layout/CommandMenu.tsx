import { CommandPalette } from "@astryxdesign/core/CommandPalette";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { createStaticSource } from "@astryxdesign/core/Typeahead";
import { useTranslate } from "ra-core";
import { useEffect, useMemo, useState } from "react";
import { useCommandItems } from "./useCommandItems";

export interface CommandMenuProps {
  className?: string;
}

const isMac = () => {
  if (typeof navigator === "undefined") return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    "";
  return /mac|iphone|ipad/i.test(platform);
};

/** 위쪽 바의 검색 버튼과 ⌘K 명령 팔레트. react-admin에 없는 부품이다. */
export function CommandMenu({ className }: CommandMenuProps) {
  const translate = useTranslate();
  const [open, setOpen] = useState(false);
  const items = useCommandItems();
  const label = translate("app.command.search", { _: "Search" });
  const hint = isMac() ? "⌘K" : "Ctrl K";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const source = useMemo(
    () =>
      createStaticSource(
        items.map(({ id, label: text, group }) => ({ id, label: text, auxiliaryData: { group } })),
      ),
    [items],
  );

  return (
    <>
      <Button
        className={className}
        label={`${label}  ${hint}`}
        variant="secondary"
        icon={<Icon icon="ra:search" />}
        onClick={() => setOpen(true)}
      />
      <CommandPalette
        isOpen={open}
        onOpenChange={setOpen}
        searchSource={source}
        label={label}
        onValueChange={(id) => items.find((item) => item.id === id)?.run()}
      />
    </>
  );
}
