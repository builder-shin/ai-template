import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Form, required, useLogin, useNotify, useTranslate } from "ra-core";
import { useState, type ReactNode } from "react";
import { PasswordInput } from "../input/PasswordInput";
import { TextInput } from "../input/TextInput";

export interface LoginFormProps {
  redirectTo?: string;
  className?: string;
  children?: ReactNode;
}

type FormData = { username: string; password: string };

export function LoginForm({ redirectTo, className, children }: LoginFormProps) {
  const [loading, setLoading] = useState(false);
  const login = useLogin();
  const translate = useTranslate();
  const notify = useNotify();

  const submit = (values: FormData) => {
    setLoading(true);
    login(values, redirectTo)
      .then(() => setLoading(false))
      .catch((error) => {
        setLoading(false);
        notify(
          typeof error === "string"
            ? error
            : typeof error === "undefined" || !error.message
              ? "ra.auth.sign_in_error"
              : error.message,
          {
            type: "error",
            messageArgs: {
              _: typeof error === "string" ? error : error?.message ? error.message : undefined,
            },
          },
        );
      });
  };

  return (
    <Form
      onSubmit={submit as (values: object) => void}
      mode="onChange"
      noValidate
      className={className ?? ""}
    >
      <VStack gap={4}>
        {children ?? (
          <>
            <TextInput
              autoFocus
              source="username"
              label={translate("ra.auth.username")}
              autoComplete="username"
              validate={required()}
            />
            <PasswordInput
              source="password"
              label={translate("ra.auth.password")}
              autoComplete="current-password"
              validate={required()}
            />
          </>
        )}
        <Button
          type="submit"
          variant="primary"
          width="100%"
          label={translate("ra.auth.sign_in")}
          isLoading={loading}
        />
      </VStack>
    </Form>
  );
}
