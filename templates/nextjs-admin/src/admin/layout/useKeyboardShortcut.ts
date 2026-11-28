import { useEvent } from "ra-core";
import { useEffect } from "react";

const SEQUENCE_TIMEOUT = 1000; // react-hotkeys-hook 기본값

const matches = (event: KeyboardEvent, combo: string) => {
  const parts = combo.toLowerCase().split("+");
  const key = parts.pop();
  const has = (name: string) => parts.includes(name);
  return (
    event.key.toLowerCase() === (key === "esc" ? "escape" : key) &&
    event.shiftKey === has("shift") &&
    event.altKey === has("alt") &&
    event.ctrlKey === (has("ctrl") || (has("mod") && !event.metaKey)) &&
    event.metaKey === (has("meta") || (has("mod") && !event.ctrlKey))
  );
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * react-hotkeys-hook useHotkeys의 작은 대체다(의존성을 더하지 않는다). `+` 조합과 `>` 순서만 읽는다.
 * shortcut: 쉼표 목록·범위·keyup은 없다. 필요하면 react-hotkeys-hook을 들인다.
 */
export function useKeyboardShortcut(shortcut: string | undefined, onShortcut: () => void) {
  const handler = useEvent(onShortcut);
  useEffect(() => {
    if (!shortcut) return;
    const steps = shortcut.split(">");
    let index = 0;
    let last = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      if (event.timeStamp - last > SEQUENCE_TIMEOUT) index = 0;
      last = event.timeStamp;
      if (!matches(event, steps[index]!)) index = matches(event, steps[0]!) ? 1 : 0;
      else index += 1;
      if (index < steps.length) return;
      index = 0;
      event.preventDefault();
      handler();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcut, handler]);
}
