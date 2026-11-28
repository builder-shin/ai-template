import { createContext } from "react";

/** TabbedFormView가 위치 맞춤을 콘텐츠 탭에 알린다. react-admin처럼 탭 clone에는 그 prop을 넘기지 않는다. */
export const TabbedFormSyncContext = createContext(true);
