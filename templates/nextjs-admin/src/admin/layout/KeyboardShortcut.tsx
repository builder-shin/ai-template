import { Kbd } from "@astryxdesign/core/Kbd";
import { HStack } from "@astryxdesign/core/Stack";

export interface KeyboardShortcutProps {
  className?: string;
  keyboardShortcut?: string;
}

/** react-hotkeys-hook 형식(`mod+k`, 순서는 `G>S`)의 단축키를 순서마다 Astryx Kbd로 보인다. */
export function KeyboardShortcut({ className, keyboardShortcut }: KeyboardShortcutProps) {
  if (!keyboardShortcut) return null;
  return (
    <HStack gap={1} vAlign="center" className={className ?? ""}>
      {keyboardShortcut.split(">").map((sequence, index) => (
        <Kbd key={`${sequence}-${index}`} keys={sequence} />
      ))}
    </HStack>
  );
}
