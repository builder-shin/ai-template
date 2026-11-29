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

// jsdom 30은 어디에도 선언되지 않은 사용자 정의 속성(--x)의 계산값을 조상마다 다시 재귀로 찾아
// 깊이에 따라 지수로 느려진다(깊이 22에서 0.3초, 25에서 2.7초). Astryx 눌림 효과는 pointerup마다
// 타이밍 토큰 15개를 읽어 user.click 한 번이 10초쯤 걸렸다. 시험에는 테마 CSS가 없어 토큰이 비어 있다.
// 자신·조상의 inline style과 문서의 어떤 규칙에도 없으면 jsdom이 돌려줄 값과 같은 ""를 바로 돌려준다.
// shortcut: 어느 규칙이든 그 토큰을 선언하면(선택자가 맞지 않아도) 원래의 지수 경로로 돌아간다. 시험에
// 테마 CSS나 토큰을 선언하는 <style>을 들이면, 선언한 가장 가까운 조상에서 native 값을 읽는 방식으로 바꾼다.
if (typeof window !== "undefined") {
  const computedOwner = new WeakMap<CSSStyleDeclaration, Element>();
  const nativeComputedStyle = window.getComputedStyle;
  window.getComputedStyle = function (element: Element, pseudoElement?: string | null) {
    const style = nativeComputedStyle.call(window, element, pseudoElement);
    computedOwner.set(style, element);
    return style;
  };
  globalThis.getComputedStyle = window.getComputedStyle;

  const rulesDeclare = (rules: CSSRuleList, property: string): boolean =>
    [...rules].some(
      (rule) =>
        (rule instanceof CSSStyleRule && rule.style.getPropertyValue(property) !== "") ||
        ("cssRules" in rule && rulesDeclare(rule.cssRules as CSSRuleList, property)) ||
        (rule instanceof CSSImportRule &&
          !!rule.styleSheet &&
          rulesDeclare(rule.styleSheet.cssRules, property)),
    );
  const mayDeclare = (element: Element, property: string) => {
    for (let node: Element | null = element; node; node = node.parentElement)
      if ((node as HTMLElement).style?.getPropertyValue(property)) return true;
    return [...element.ownerDocument.styleSheets].some((sheet) =>
      rulesDeclare(sheet.cssRules, property),
    );
  };

  const nativeGetPropertyValue = CSSStyleDeclaration.prototype.getPropertyValue;
  CSSStyleDeclaration.prototype.getPropertyValue = function (
    this: CSSStyleDeclaration,
    property: string,
  ) {
    const owner = computedOwner.get(this);
    if (owner && property.startsWith("--") && !mayDeclare(owner, property)) return "";
    return nativeGetPropertyValue.call(this, property);
  };
}

// ra-core는 화면을 옮길 때 window.scrollTo를 부른다. jsdom에는 배치가 없어 "Not implemented"만 남기므로 비운다.
if (typeof window !== "undefined") window.scrollTo = () => {};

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

// Astryx 필드 상태·토스트는 같은 문구를 body의 공유 알림 영역에 다음 프레임에 옮겨 적고 2초 뒤 지운다.
// 그 사이 *ByText는 같은 문구를 둘 찾아 기본 대기(1초)를 넘길 때까지 재시도했다(부하 때 시험이 실패).
// 화면에 보이는 문구만 찾도록 알림 영역을 기본으로 건너뛴다. 알림 자체는 role(alert·status)로 찾는다.
// 열린 대화 상자 안에서는 dialog 안의 모달 알림 영역에 옮겨 적는다.
if (typeof window !== "undefined") {
  const { configure } = await import("@testing-library/react");
  configure({
    defaultIgnore: "script, style, [data-astryx-live-region], [data-astryx-modal-live-region]",
    // 조합 check는 web·api와 동시에 돌아 CPU가 붐빈다. 기본 1초로는 권한 확인 뒤 그리는 화면을 놓쳤다.
    asyncUtilTimeout: 5000,
  });
}

export {};
