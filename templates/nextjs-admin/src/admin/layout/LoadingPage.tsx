import { Loading, type LoadingProps } from "./Loading";

export type LoadingPageProps = LoadingProps;

/** 앱을 여는 동안의 전체 화면 Loading. 기본 문구는 Loading과 같다. */
export function LoadingPage(props: LoadingPageProps) {
  return <Loading {...props} />;
}
