import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack, Stack } from "@astryxdesign/core/Stack";
import {
  Form,
  RecordContextProvider,
  useNotify,
  useRecordContext,
  useResourceContext,
  useTranslate,
  useUpdate,
  type RaRecord,
  type UseUpdateOptions,
} from "ra-core";
import { useReducer, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { TextField } from "../field/TextField";
import { TextInput } from "./TextInput";

export type InPlaceEditorAction =
  | { type: "edit" }
  | { type: "save"; values: unknown }
  | { type: "cancel" }
  | { type: "success" }
  | { type: "error"; error: unknown };

export type InPlaceEditorValue =
  { state: "editing" } | { state: "saving"; values: unknown } | { state: "reading" };

export interface InPlaceEditorProps<RecordType extends RaRecord = RaRecord, ErrorType = Error> {
  source?: string;
  mutationMode?: "optimistic" | "pessimistic" | "undoable";
  mutationOptions?: UseUpdateOptions<RecordType, ErrorType>;
  cancelOnBlur?: boolean;
  notifyOnSuccess?: boolean;
  resource?: string;
  showButtons?: boolean;
  children?: ReactNode;
  editor?: ReactNode;
  className?: string;
}

const reducer = (_: InPlaceEditorValue, action: InPlaceEditorAction): InPlaceEditorValue => {
  switch (action.type) {
    case "edit":
      return { state: "editing" };
    case "save":
      return { state: "saving", values: action.values };
    default:
      return { state: "reading" };
  }
};

/** lodash isEqual 대신 폼 값(원시값·배열·객체·Date)만 깊게 비교한다. */
function isDeepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) =>
    isDeepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  );
}

/**
 * 값을 보이다가 누르면 편집 입력으로 바뀐다. Enter·바깥 누르기에 저장하고 Esc에 취소한다.
 * 편집 입력은 Form 안에 있으므로 다른 Form 안에서 쓰지 않는다(react-admin과 같다).
 */
export const InPlaceEditor = <RecordType extends RaRecord = RaRecord, ErrorType = Error>(
  props: InPlaceEditorProps<RecordType, ErrorType>,
) => {
  const {
    source,
    mutationMode,
    mutationOptions = {},
    className,
    cancelOnBlur,
    children = source ? <TextField source={source} /> : null,
    editor = source ? (
      <TextInput source={source} label={false} autoFocus helperText={false} />
    ) : null,
    showButtons,
    notifyOnSuccess,
  } = props;

  if (!source && !children && !editor) {
    throw new Error("InPlaceEditor requires either a source prop or children or editor prop");
  }
  if (mutationMode === "undoable" && !notifyOnSuccess) {
    throw new Error(
      "InPlaceEditor requires notifyOnSuccess to be true when mutationMode is undoable",
    );
  }

  const [state, dispatch] = useReducer(reducer, { state: "reading" });
  const record = useRecordContext<RecordType>();
  const resource = useResourceContext(props);
  const notify = useNotify();
  const translate = useTranslate();
  const [update] = useUpdate<RecordType, ErrorType>();

  const {
    meta: mutationMeta,
    onSuccess = () => {
      dispatch({ type: "success" });
      if (mutationMode !== "undoable" && !notifyOnSuccess) return;
      notify(`resources.${resource}.notifications.updated`, {
        type: "info",
        messageArgs: {
          smart_count: 1,
          _: translate("ra.notification.updated", { smart_count: 1 }),
        },
        undoable: mutationMode === "undoable",
      });
    },
    onError = (error: ErrorType) => {
      notify("ra.notification.http_error", {
        type: "error",
        messageArgs: { _: (error as { message?: string })?.message },
      });
      dispatch({ type: "error", error });
    },
    ...otherMutationOptions
  } = mutationOptions;

  const handleSave = (values: Partial<RecordType>) => {
    if (!record) throw new Error("No record found");
    if (isDeepEqual(values, record)) {
      dispatch({ type: "cancel" });
      return;
    }
    dispatch({ type: "save", values });
    update(resource, { id: record.id, data: values, previousData: record, meta: mutationMeta }, {
      onSuccess,
      onError,
      ...(mutationMode ? { mutationMode } : {}),
      ...otherMutationOptions,
    } as UseUpdateOptions<RecordType, ErrorType>);
  };

  // react-admin의 숨긴 제출 버튼 대신 폼을 직접 제출한다. 원시 <button>을 쓰지 않는다.
  const submit = (element: Element) => element.closest("form")?.requestSubmit();

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") dispatch({ type: "cancel" });
    // 숨긴 제출 버튼이 있을 때처럼 입력 칸의 Enter는 폼을 제출한다. 자식이 처리한 Enter는 그대로 둔다.
    // 한글 등 IME 조합을 끝내는 Enter는 브라우저의 암묵 제출처럼 건너뛴다.
    if (
      event.key === "Enter" &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229 &&
      !event.defaultPrevented &&
      event.target instanceof HTMLInputElement
    ) {
      event.preventDefault();
      submit(event.currentTarget);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as HTMLElement | null;
    // 편집 영역 안이나 Astryx 팝업(Selector 목록 등, [popover])으로 옮기면 그대로 둔다.
    if (next && (event.currentTarget.contains(next) || next.closest?.("[popover]"))) return;
    if (cancelOnBlur) {
      dispatch({ type: "cancel" });
      return;
    }
    if (state.state === "editing") submit(event.currentTarget);
  };

  const content = () => {
    switch (state.state) {
      case "reading":
        return (
          <Stack
            className="RaInPlaceEditor-reading"
            role="button"
            tabIndex={0}
            onClick={() => dispatch({ type: "edit" })}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                dispatch({ type: "edit" });
              }
            }}
          >
            {children}
          </Stack>
        );
      case "editing":
        return (
          <Form
            onSubmit={(values: Record<string, unknown>) =>
              handleSave(values as Partial<RecordType>)
            }
          >
            <HStack
              className="RaInPlaceEditor-editing"
              gap={1}
              vAlign="center"
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
            >
              {editor}
              {showButtons ? (
                <>
                  <IconButton
                    label={translate("ra.action.save")}
                    icon={<Icon icon="ra:save" />}
                    variant="ghost"
                    size="sm"
                    type="submit"
                  />
                  <IconButton
                    label={translate("ra.action.cancel")}
                    icon={<Icon icon="ra:close" />}
                    variant="ghost"
                    size="sm"
                    onClick={() => dispatch({ type: "cancel" })}
                  />
                </>
              ) : null}
            </HStack>
          </Form>
        );
      case "saving":
        // 저장하는 동안 새 값으로 그려 깜빡이지 않게 한다.
        return (
          <RecordContextProvider value={state.values as RaRecord}>
            <Stack className="RaInPlaceEditor-saving">{children}</Stack>
          </RecordContextProvider>
        );
    }
  };

  return (
    <Stack className={["RaInPlaceEditor-root", className].filter(Boolean).join(" ")}>
      {content()}
    </Stack>
  );
};
