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
  // InfinitePagination이 쓴다. 배치가 없어 교차를 알리지 않는다. 알려야 하는 테스트는 vi.stubGlobal로 바꾼다.
  globalThis.IntersectionObserver ??= class {
    readonly root = null;
    readonly rootMargin = "0px";
    readonly scrollMargin = "0px";
    readonly thresholds = [0];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

// jsdom의 <dialog>에는 show·showModal·close가 없다(Astryx AlertDialog·비모달 Drawer가 쓴다).
const dialog = typeof window !== "undefined" ? window.HTMLDialogElement?.prototype : undefined;
if (dialog && !dialog.showModal) {
  dialog.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  dialog.show = dialog.showModal;
  dialog.close = function (this: HTMLDialogElement) {
    // 브라우저처럼 열린 dialog에서만 close 이벤트를 보낸다.
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// ProseMirror(Tiptap)가 커서 위치를 재는 API다. jsdom에는 배치가 없어 빈 사각형을 돌려준다.
if (typeof window !== "undefined") {
  const empty = () => new DOMRect(0, 0, 0, 0);
  const rects = () =>
    Object.assign([] as DOMRect[], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect ??= empty;
  Range.prototype.getClientRects ??= rects;
  // 배치가 없으니 좌표 대신 마지막 포인터 이벤트의 대상을 "그 점의 요소"로 본다.
  // null을 돌려주면 Astryx 메뉴(useMenuPress)가 손을 뗀 곳에 아무것도 없다고 보고 고르지 않는다.
  let lastTarget: Element | null = null;
  for (const type of ["pointerdown", "pointermove", "pointerup", "mousedown", "mouseup", "click"])
    window.addEventListener(
      type,
      (event) => {
        if (event.target instanceof Element) lastTarget = event.target;
      },
      true,
    );
  document.elementFromPoint ??= () => (lastTarget?.isConnected ? lastTarget : null);
}
