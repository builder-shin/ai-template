import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  Form,
  required,
  useInput,
  useLogin,
  useNotify,
  useTranslate,
  type ValidationErrorMessage,
} from "ra-core";
import { useState, type ReactNode } from "react";

export interface LoginFormProps {
  redirectTo?: string;
  className?: string;
  children?: ReactNode;
}

type FormData = { username: string; password: string };

// ra-core 검증기는 오류를 "@@react-admin@@" 뒤의 JSON으로 싣는다(ValidationError와 같은 해석).
const prefix = "@@react-admin@@";
function validationText(message: string, translate: ReturnType<typeof useTranslate>) {
  const error: ValidationErrorMessage = message.startsWith(prefix)
    ? JSON.parse(message.slice(prefix.length))
    : message;
  return typeof error === "string"
    ? translate(error, { _: error })
    : translate(error.message, { _: error.message, ...error.args });
}

function LoginInput(props: {
  source: keyof FormData;
  label: string;
  type: "text" | "password";
  autoComplete: string;
  hasAutoFocus?: boolean;
}) {
  const translate = useTranslate();
  const { field, fieldState, formState } = useInput({ source: props.source, validate: required() });
  const message = fieldState.error?.message;
  const shown = message && (fieldState.isTouched || formState.isSubmitted);
  return (
    <TextInput
      label={props.label}
      type={props.type}
      value={field.value ?? ""}
      onChange={(value) => field.onChange(value)}
      htmlName={field.name}
      autoComplete={props.autoComplete}
      hasAutoFocus={props.hasAutoFocus ?? false}
      isRequired
      {...(shown ? { status: { type: "error", message: validationText(message, translate) } } : {})}
    />
  );
}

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
            <LoginInput
              source="username"
              label={translate("ra.auth.username")}
              type="text"
              autoComplete="username"
              hasAutoFocus
            />
            <LoginInput
              source="password"
              label={translate("ra.auth.password")}
              type="password"
              autoComplete="current-password"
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
