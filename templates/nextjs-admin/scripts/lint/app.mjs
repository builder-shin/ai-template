import { architectureConfig } from "./boundaries.mjs";

const SERVER_MODULE = "토큰을 다루는 서버 모듈이다.";
const clientTypes = ["admin", "providers", "resource"];

/** admin의 계층 방향을 검사한다. 화면층 → 앱 코드 방향은 막고, 서버 모듈은 클라이언트 계층에서 막는다. */
export function appArchitectureConfig(root) {
  const config = architectureConfig(root, {
    serverFiles: /\/src\/(?:bff\/|app\/bff\/)/,
    elements: [
      { type: "admin", pattern: "src/admin" },
      { type: "providers", pattern: "src/providers" },
      { type: "bff", pattern: "src/bff" },
      { type: "resource", pattern: "src/resources/*", capture: ["name"] },
      { type: "registry", pattern: "src/resources" },
    ],
    policies: [
      {
        from: { element: { type: "admin" } },
        disallow: {
          to: {
            element: {
              types: {
                anyOf: ["providers", "bff", "resource", "registry", "app", "lib"],
              },
            },
          },
        },
        message: "화면층은 앱 코드에 의존하지 않는다.",
      },
      {
        from: { element: { type: "providers" } },
        disallow: {
          to: {
            element: {
              types: { anyOf: ["admin", "resource", "registry", "app", "bff"] },
            },
          },
        },
        message: "providers는 화면·앱 코드에 의존하지 않는다.",
      },
      {
        from: { element: { type: "resource" } },
        disallow: { to: { element: { types: { anyOf: ["resource", "app", "bff"] } } } },
        message: "리소스는 다른 리소스와 app·bff에 의존하지 않는다.",
      },
      {
        // 같은 리소스 안의 import는 허용한다.
        dependency: { relationship: { to: "internal" } },
        allow: { to: { element: { type: "resource" } } },
      },
      {
        from: { element: { type: "app" } },
        disallow: { to: { element: { type: "registry", fileInternalPath: "!index.ts" } } },
        message: "app은 등록 목록을 src/resources/index.ts로만 가져온다.",
      },
      {
        from: { element: { type: "app" } },
        disallow: { to: { element: { type: "resource" } } },
        message: "app은 리소스 내부를 직접 가져오지 않고 src/resources/index.ts로만 가져온다.",
      },
      {
        from: { element: { types: { anyOf: clientTypes } } },
        disallow: {
          to: {
            element: { type: "bff" },
          },
        },
        message: SERVER_MODULE,
      },
      {
        from: { element: { types: { anyOf: clientTypes } } },
        disallow: { to: { file: { categories: "server" } } },
        message: SERVER_MODULE,
      },
      {
        // astryx theme add가 다시 만드는 테마 등록 파일. app만 가져온다.
        from: { element: { types: { anyOf: clientTypes } } },
        disallow: { to: { file: { categories: "themes" } } },
        message: "테마 등록 파일은 app만 가져온다.",
      },
    ],
  });
  config.settings["boundaries/files"] = [
    { category: "themes", pattern: "src/astryx-themes.ts" },
    {
      category: "server",
      pattern: [
        "src/lib/session/**",
        "src/lib/api/client.ts",
        "src/lib/api/request-client.ts",
        "src/lib/api/session-client.ts",
      ],
    },
  ];
  return config;
}
