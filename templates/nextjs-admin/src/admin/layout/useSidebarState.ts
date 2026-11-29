import { useStore } from "ra-core";

/** react-admin useSidebarState. store 키 sidebar.open, 기본은 열림이다. */
export const useSidebarState = () => useStore<boolean>("sidebar.open", true);
