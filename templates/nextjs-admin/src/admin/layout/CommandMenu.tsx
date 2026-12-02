import { CommandPalette, CommandPaletteInput } from "@astryxdesign/core/CommandPalette";
import { useAppShellMobile } from "@astryxdesign/core/AppShell";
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
  const { isMobile } = useAppShellMobile();
  const items = useCommandItems();
  const label = translate("app.command.search", { _: "Search" });
  const hint = isMac() ? "⌘K" : "Ctrl K";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // 한글 입력 중에는 key가 자모·Process라 물리 키(code)도 본다.
      const isK = event.code === "KeyK" || event.key?.toLowerCase() === "k";
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && isK) {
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
        label={label}
        aria-keyshortcuts="Meta+K Control+K"
        variant="secondary"
        icon={<Icon icon="ra:search" />}
        onClick={() => setOpen(true)}
      >
        {isMobile ? label : `${label} ${hint}`}
      </Button>
      <CommandPalette
        isOpen={open}
        onOpenChange={setOpen}
        searchSource={source}
        label={label}
        // Astryx ko-KR 문구에 입력 이름이 없어 기본 입력이 영어 "Search commands"로 읽힌다.
        input={<CommandPaletteInput label={label} />}
        onValueChange={(id) => items.find((item) => item.id === id)?.run()}
      />
    </>
  );
}
