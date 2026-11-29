import { useHandleAuthCallback } from "ra-core";
import { Loading } from "../layout/Loading";
import { AuthError } from "./AuthError";

/** OAuth 같은 외부 인증이 돌아오는 `/auth-callback` 화면. authProvider.handleCallback을 기다린다. */
export function AuthCallback() {
  const { error } = useHandleAuthCallback();
  if (error)
    return (
      <AuthError {...((error as Error)?.message ? { message: (error as Error).message } : {})} />
    );
  return <Loading />;
}
