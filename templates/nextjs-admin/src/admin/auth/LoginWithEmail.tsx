import { required, useTranslate } from "ra-core";
import { PasswordInput } from "../input/PasswordInput";
import { TextInput } from "../input/TextInput";
import { Login, type LoginProps } from "./Login";
import { LoginForm } from "./LoginForm";

/** username 대신 email 칸으로 로그인하는 Login. */
export function LoginWithEmail(props: LoginProps) {
  const translate = useTranslate();
  return (
    <Login {...props}>
      <LoginForm>
        <TextInput
          autoFocus
          source="email"
          label={translate("ra.auth.email", { _: "Email" })}
          autoComplete="email"
          type="email"
          validate={required()}
        />
        <PasswordInput
          source="password"
          label={translate("ra.auth.password", { _: "Password" })}
          autoComplete="current-password"
          validate={required()}
        />
      </LoginForm>
    </Login>
  );
}
