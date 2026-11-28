// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import { FileField, FileInput, Form, ImageField, ImageInput } from "..";

beforeEach(() => {
  // jsdom에는 객체 URL이 없다.
  URL.createObjectURL = vi.fn((file: Blob) => `blob:${(file as File).name}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

const translate = createI18nProvider().translate;

function renderForm(children: ReactNode, record: Record<string, unknown> = {}) {
  const onSubmit = vi.fn();
  const { container } = renderAdmin(
    <Form record={record} onSubmit={onSubmit}>
      {children}
      <button type="submit">save</button>
    </Form>,
  );
  const user = userEvent.setup();
  const fileInput = () => container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const submit = async () => {
    await user.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    return onSubmit.mock.calls.at(-1)?.[0] as Record<string, unknown>;
  };
  return { user, fileInput, submit };
}

it("FileInput은 고른 파일을 rawFile·src·title 값으로 두고 미리보기를 그린다", async () => {
  const { user, fileInput, submit } = renderForm(
    <FileInput source="attachments">
      <FileField source="src" title="title" />
    </FileInput>,
  );
  expect(screen.getByText(translate("ra.input.file.upload_single"))).toBeTruthy();
  const file = new File(["pdf"], "invoice.pdf", { type: "application/pdf" });

  await user.upload(fileInput(), file);

  const link = await screen.findByRole("link", { name: "invoice.pdf" });
  expect(link.getAttribute("href")).toBe("blob:invoice.pdf");
  expect((await submit()).attachments).toEqual({
    rawFile: file,
    src: "blob:invoice.pdf",
    title: "invoice.pdf",
  });
});

it("ImageInputPreview의 지우기는 validateFileRemoval이 거절하면 값을 남긴다", async () => {
  let allow = false;
  const validateFileRemoval = vi.fn(() => (allow ? Promise.resolve(true) : Promise.reject()));
  const onRemove = vi.fn();
  const picture = { src: "http://storage.test/a.png", title: "a.png" };
  const { user, submit } = renderForm(
    <ImageInput source="pictures" validateFileRemoval={validateFileRemoval} onRemove={onRemove}>
      <ImageField source="src" title="title" />
    </ImageInput>,
    { pictures: picture },
  );
  const remove = screen.getByRole("button", { name: translate("ra.action.delete") });

  await user.click(remove);
  await waitFor(() => expect(validateFileRemoval).toHaveBeenCalledWith(picture));
  expect(screen.getByRole("img", { name: "a.png" })).toBeTruthy();
  expect(onRemove).not.toHaveBeenCalled();
  expect((await submit()).pictures).toEqual(picture);

  allow = true;
  await user.click(remove);
  await waitFor(() => expect(screen.queryByRole("img", { name: "a.png" })).toBeNull());
  expect(onRemove).toHaveBeenCalledWith(picture);
  expect((await submit()).pictures).toBeNull();
});

it("maxSize를 넘는 파일은 오류를 보이고 값에 넣지 않는다", async () => {
  const { user, fileInput, submit } = renderForm(
    <ImageInput source="pictures" accept={{ "image/*": [] }} maxSize={4} minSize={2}>
      <ImageField source="src" title="title" />
    </ImageInput>,
  );
  expect(fileInput().accept).toBe("image/*");

  await user.upload(fileInput(), new File(["12345"], "big.png", { type: "image/png" }));
  expect(await screen.findByText(/big\.png/)).toBeTruthy();
  // minSize보다 작은 파일은 react-dropzone처럼 알림 없이 버린다.
  await user.upload(fileInput(), new File(["1"], "tiny.png", { type: "image/png" }));

  expect(screen.queryByRole("img")).toBeNull();
  expect((await submit()).pictures).toBeFalsy();
});
