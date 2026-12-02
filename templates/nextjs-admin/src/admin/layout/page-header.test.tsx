// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { renderAdminApp, createI18nProvider } from "../../../scripts/test/admin-render";
import { Text } from "@astryxdesign/core/Text";
import { Route } from "react-router-dom";
import { AppBar, CustomRoutes, Layout, Resource, Title, type LayoutProps } from "..";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const withMessages = (extra: Record<string, unknown>) => {
  const base = createI18nProvider();
  return {
    ...base,
    translate: (key: string, options?: Record<string, unknown>) => {
      const found = extra[key];
      return typeof found === "string" ? found : base.translate(key, options);
    },
  };
};

it("list title renders in the page header, not the top bar", async () => {
  renderAdminApp(<Resource name="posts" list={() => <Title title="글 목록" />} />, {
    path: "/posts",
  });

  const heading = await screen.findByRole("heading", { name: "글 목록" });
  expect(within(screen.getByRole("banner")).queryByText("글 목록")).toBeNull();
  expect(heading.closest('[role="banner"]')).toBeNull();
  expect(heading.id).toBe("react-admin-title");
});

it("title on a custom route still renders", async () => {
  renderAdminApp(
    <CustomRoutes>
      <Route path="/custom" element={<Title title="X" />} />
    </CustomRoutes>,
    { path: "/custom" },
  );

  const heading = await screen.findByRole("heading", { name: "X" });
  expect(heading.id).toBe("react-admin-title");
  expect(heading.closest('[role="banner"]')).toBeNull();
});

it("description renders only when the key exists", async () => {
  const i18nProvider = withMessages({ "resources.posts.description": "글을 관리합니다" });
  renderAdminApp(
    <>
      <Resource name="posts" list={() => <Title title="글" />} />
      <Resource name="tags" list={() => <Title title="태그" />} />
    </>,
    { path: "/posts", i18nProvider: i18nProvider as never },
  );
  expect(await screen.findByText("글을 관리합니다")).toBeTruthy();
  cleanup();

  renderAdminApp(<Resource name="tags" list={() => <Title title="태그" />} />, {
    path: "/tags",
    i18nProvider: i18nProvider as never,
  });
  await screen.findByRole("heading", { name: "태그" });
  expect(document.getElementById("react-admin-description")?.textContent ?? "").toBe("");
});

it("AppBar children still render in the top bar", async () => {
  const MyLayout = ({ children }: LayoutProps) => (
    <Layout
      appBar={() => (
        <AppBar>
          <Text>Custom</Text>
        </AppBar>
      )}
    >
      {children}
    </Layout>
  );
  renderAdminApp(<Resource name="posts" list={() => <Title title="글" />} />, {
    path: "/posts",
    layout: MyLayout,
  });

  expect(within(await screen.findByRole("banner")).getByText("Custom")).toBeTruthy();
  await waitFor(() => expect(document.getElementById("react-admin-title")?.textContent).toBe("글"));
});

const toggleName = createI18nProvider().translate("ra.action.close_menu");

it("desktop top bar has the sidebar toggle and the sidebar has no second collapse button", async () => {
  renderAdminApp(<Resource name="posts" list={() => <Title title="글" />} />, { path: "/posts" });

  const banner = await screen.findByRole("banner");
  expect(within(banner).getAllByRole("button", { name: toggleName })).toHaveLength(1);
  expect(screen.getAllByRole("button", { name: toggleName })).toHaveLength(1);
});

it("mobile width does not render our toggle (AppShell drawer button owns it)", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
  renderAdminApp(<Resource name="posts" list={() => <Title title="글" />} />, { path: "/posts" });

  await screen.findByRole("heading", { name: "글" });
  expect(screen.queryAllByRole("button", { name: toggleName })).toHaveLength(0);
});
