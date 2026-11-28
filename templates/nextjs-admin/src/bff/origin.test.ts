import { expect, it } from "vitest";
import { isSameOrigin } from "./origin";

it("상태 변경은 같은 출처의 Origin만 받는다", () => {
  const request = (origin?: string) =>
    new Request("http://localhost:3001/bff/api/posts", {
      method: "POST",
      ...(origin === undefined ? {} : { headers: { origin } }),
    });
  const app = "http://localhost:3001/admin";
  expect(isSameOrigin(request("http://localhost:3001"), app)).toBe(true);
  expect(isSameOrigin(request("http://localhost:3002"), app)).toBe(false);
  expect(isSameOrigin(request(), app)).toBe(false);
  expect(isSameOrigin(request("null"), app)).toBe(false);
});
