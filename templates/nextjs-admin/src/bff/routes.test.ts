import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { expect, it } from "vitest";
import { matchProxyRoute, proxyRoutes } from "./routes";

it("계약 경로와 메서드만 통과시킨다", () => {
  expect(matchProxyRoute(["posts"], "GET")).toEqual({ ok: true, path: "/posts" });
  expect(matchProxyRoute(["posts", "p1"], "PATCH")).toEqual({ ok: true, path: "/posts/p1" });
});

it("허용 목록 밖 경로는 404, 메서드가 다르면 405다", () => {
  expect(matchProxyRoute(["posts"], "DELETE")).toEqual({
    ok: false,
    status: 405,
    allow: "GET, POST",
  });
  for (const segments of [["sessions"], ["me"], ["posts", "p1", "author"]])
    expect(matchProxyRoute(segments, segments[0] === "sessions" ? "POST" : "GET")).toEqual({
      ok: false,
      status: 404,
    });
});

it.each([
  [[".."]],
  [["posts", ".."]],
  [["posts", "a/b"]],
  [["posts", "%2e%2e"]],
  [["posts", ""]],
  [["posts", "a\\b"]],
  [["posts", "a..b"]],
  [[]],
])("인코딩한 점·슬래시와 빈 구간은 404다 (%j)", (segments) => {
  expect(matchProxyRoute(segments, "GET")).toEqual({ ok: false, status: 404 });
});

it("허용 목록의 모든 경로·메서드가 계약에 있다", () => {
  const contract = parse(
    readFileSync(new URL("../../contract/openapi.yaml", import.meta.url), "utf8"),
  ) as { paths: Record<string, Record<string, unknown>> };
  for (const [route, methods] of Object.entries(proxyRoutes))
    for (const method of methods)
      expect(
        contract.paths[`/api/v1${route}`]?.[method.toLowerCase()],
        `${method} ${route}`,
      ).toBeDefined();
});

it("files는 GET·POST와 {id}의 GET·PATCH만 열린다", () => {
  expect(matchProxyRoute(["files"], "POST")).toEqual({ ok: true, path: "/files" });
  expect(matchProxyRoute(["files"], "GET")).toEqual({ ok: true, path: "/files" });
  expect(matchProxyRoute(["files", "f1"], "GET")).toEqual({ ok: true, path: "/files/f1" });
  expect(matchProxyRoute(["files", "f1"], "PATCH")).toEqual({ ok: true, path: "/files/f1" });
  expect(matchProxyRoute(["files"], "DELETE")).toEqual({
    ok: false,
    status: 405,
    allow: "GET, POST",
  });
  expect(matchProxyRoute(["files", "f1"], "DELETE")).toEqual({
    ok: false,
    status: 405,
    allow: "GET, PATCH",
  });
});

it("audit-logs는 읽기만 열린다", () => {
  expect(matchProxyRoute(["audit-logs"], "GET")).toEqual({ ok: true, path: "/audit-logs" });
  expect(matchProxyRoute(["audit-logs", "a1"], "GET")).toEqual({
    ok: true,
    path: "/audit-logs/a1",
  });
  expect(matchProxyRoute(["audit-logs"], "POST")).toEqual({
    ok: false,
    status: 405,
    allow: "GET",
  });
  for (const method of ["PATCH", "DELETE"])
    expect(matchProxyRoute(["audit-logs", "a1"], method)).toEqual({
      ok: false,
      status: 405,
      allow: "GET",
    });
});

it("realtime-tickets는 POST만 열린다", () => {
  expect(matchProxyRoute(["realtime-tickets"], "POST")).toEqual({
    ok: true,
    path: "/realtime-tickets",
  });
  for (const method of ["GET", "PATCH", "DELETE"])
    expect(matchProxyRoute(["realtime-tickets"], method)).toEqual({
      ok: false,
      status: 405,
      allow: "POST",
    });
});
