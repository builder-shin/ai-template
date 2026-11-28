import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";
import { expect, it } from "vitest";
import { bffOwnedRoutes, matchProxyRoute, proxyRoutes } from "./routes";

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

it("권한 코드처럼 `:`가 든 id는 허용하고 백엔드에는 %3A로 보낸다", () => {
  expect(matchProxyRoute(["permissions", "roles:read"], "GET")).toEqual({
    ok: true,
    path: "/permissions/roles%3Aread",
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

it("서버 코드가 직접 부르는 백엔드 경로는 bffOwnedRoutes와 의도한 프록시 경로뿐이다", () => {
  // src 아래 서버 코드(BFF 처리기·세션·server action)의 리터럴 호출을 모은다. 변수·템플릿 경로는 잡지 못한다.
  // src/lib/testing은 E2E·통합 시험의 계정 준비 도우미라 런타임 BFF가 아니다.
  // Windows의 readdirSync는 역슬래시 구분자를 돌려주므로 /로 맞춘다.
  const sources = readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter(
      (file) => /\.tsx?$/.test(file) && !file.includes(".test.") && !file.startsWith("lib/testing"),
    )
    .map((file) => readFileSync(`src/${file}`, "utf8"));
  const called = new Set(
    sources.flatMap((source) =>
      [...source.matchAll(/\.(GET|POST|PATCH|DELETE)\("(\/[^"]*)"/g)].map(
        ([, method, path]) => `${method} ${path}`,
      ),
    ),
  );
  // 실시간 티켓은 server action과 브라우저 프록시가 함께 쓴다(providers/realtime.ts).
  const proxiedOnPurpose = ["POST /realtime-tickets"];
  for (const route of proxiedOnPurpose) {
    const [method, path] = route.split(" ") as [string, keyof typeof proxyRoutes];
    expect(proxyRoutes[path] as readonly string[]).toContain(method);
  }
  expect(new Set([...called].filter((route) => !proxiedOnPurpose.includes(route)))).toEqual(
    new Set(bffOwnedRoutes),
  );
});

it("BFF가 맡는 경로는 {id} 경로에 걸려도 넘기지 않고 404다", () => {
  const routes = {
    "/me": ["GET"],
    "/sessions": ["GET", "POST"],
    "/sessions/{id}": ["GET", "DELETE"],
  } as const;
  for (const method of ["GET", "DELETE"])
    expect(matchProxyRoute(["sessions", "current"], method, routes)).toEqual({
      ok: false,
      status: 404,
    });
  expect(matchProxyRoute(["sessions", "s1"], "DELETE", routes)).toEqual({
    ok: true,
    path: "/sessions/s1",
  });
  expect(matchProxyRoute(["sessions"], "POST", routes)).toEqual({ ok: false, status: 404 });
  expect(matchProxyRoute(["sessions"], "GET", routes)).toEqual({ ok: true, path: "/sessions" });
  expect(matchProxyRoute(["me"], "GET", routes)).toEqual({ ok: false, status: 404 });
  // 대소문자를 가리지 않는 백엔드가 Current를 current로 받아도 막힌다.
  for (const segments of [
    ["sessions", "Current"],
    ["sessions", "CURRENT"],
  ])
    expect(matchProxyRoute(segments, "DELETE", routes)).toEqual({ ok: false, status: 404 });
});
