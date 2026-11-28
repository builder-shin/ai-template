// jsdom에 없는 브라우저 API만 채운다. node 환경 테스트에서는 아무것도 하지 않는다.
if (typeof window !== "undefined") {
  window.matchMedia ??= (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom의 <dialog>에는 showModal·close가 없다(Astryx AlertDialog가 쓴다).
const dialog = typeof window !== "undefined" ? window.HTMLDialogElement?.prototype : undefined;
if (dialog && !dialog.showModal) {
  dialog.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  dialog.close = function (this: HTMLDialogElement) {
    // 브라우저처럼 열린 dialog에서만 close 이벤트를 보낸다.
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}
