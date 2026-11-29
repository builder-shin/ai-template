import { createContext } from "react";

/** TabbedFormView가 위치 맞춤을 콘텐츠 탭에 알린다. react-admin처럼 탭 clone에는 그 prop을 넘기지 않는다. */
export const TabbedFormSyncContext = createContext(true);

/** TabbedForm마다 다른 탭 머리·패널 id 앞부분. 한 화면의 두 폼이 id를 나누지 않게 한다. */
export const TabbedFormIdPrefixContext = createContext("form");
