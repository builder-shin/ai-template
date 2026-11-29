import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseAllDocuments, parseDocument } from "yaml";
import { readGenConfig, resolveContractPaths } from "../gen-config.mjs";
import { pnpm } from "../process.mjs";
import { findWorkspaceRoot } from "../workspace-root";

// 설치물·캐시·빌드 산출물·환경 파일(.env*)은 읽지도 복사하지도 않는다.
const skipped = /(^|[/\\])(node_modules|\.cache|\.next|\.env[^/\\]*)([/\\]|$)/;

/** 조합 workspace 잠금에서 앱(prefix)과 계약 importer만 남기고 앱을 루트(.)로 옮긴다. */
export function carveWorkspaceLock(lock: string, prefix: string) {
  const docs = parseAllDocuments(lock);
  const dependencies = docs.at(-1)!;
  const { importers } = dependencies.toJS() as { importers: Record<string, unknown> };
  dependencies.set(
    "importers",
    Object.fromEntries(
      Object.entries(importers)
        .filter(
          ([path]) =>
            path === prefix || path.startsWith(`${prefix}/`) || path.startsWith("contract/"),
        )
        .map(([path, value]) => [
          path === prefix
            ? "."
            : path.startsWith(`${prefix}/`)
              ? path.slice(prefix.length + 1)
              : path,
          value,
        ]),
    ),
  );
  return docs
    .map((doc) => {
      doc.directives.docStart = true;
      return doc.toString({ lineWidth: 0 });
    })
    .join("\n");
}

/** 생성기 시험용으로 앱을 `.cache/<cacheName>-XXXXXX/project`에 독립 workspace로 복사하고 설치한다. */
export async function copyGeneratorProject(root: string, cacheName: string) {
  mkdirSync(join(root, ".cache"), { recursive: true });
  const temporary = mkdtempSync(join(root, `.cache/${cacheName}-`));
  const project = join(temporary, "project");
  try {
    copyInto(root, project);
  } catch (error) {
    // 반환하기 전에 실패하면 호출자가 정리할 수 없으므로 여기서 지운다.
    rmSync(temporary, { recursive: true, force: true });
    throw error;
  }
  return { temporary, project };
}

function copyInto(root: string, project: string) {
  mkdirSync(project);
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (
      ["src", "scripts", "messages", "docs", "contract", "e2e", ".claude"].includes(entry.name) ||
      (!entry.isDirectory() &&
        /^(package\.json|.*config\.(ts|mjs|json)|tsconfig.*\.json|next-env\.d\.ts|\.prettierignore)$/.test(
          entry.name,
        )) ||
      [".prettierrc.json", ".gitignore", "pnpm-lock.yaml", "pnpm-workspace.yaml"].includes(
        entry.name,
      )
    ) {
      cpSync(join(root, entry.name), join(project, entry.name), {
        recursive: true,
        filter: (path) => !skipped.test(relative(root, path)),
      });
    }
  }
  // 앱 밖 계약도 독립 사본 안으로 복사하고 설정의 입력 경로를 함께 옮긴다.
  const contract = resolveContractPaths(root);
  if (contract.root !== join(root, "contract"))
    cpSync(contract.root, join(project, "contract"), {
      recursive: true,
      filter: (path) => !skipped.test(relative(contract.root, path)),
    });
  const config = readGenConfig(root);
  if (config.openapi) {
    cpSync(resolve(root, config.openapi), join(project, "openapi.json"));
    config.openapi = "openapi.json";
  }
  if (Object.keys(config).length)
    writeFileSync(
      join(project, "gen.config.json"),
      JSON.stringify({ ...config, contract: "contract" }, null, 2) + "\n",
    );
  // 조합에서도 이 사본은 앱의 독립 workspace다. 위치와 정리 방식은 그대로 둔다.
  const workspaceRoot = findWorkspaceRoot(root);
  const prefix = relative(workspaceRoot, root).replaceAll("\\", "/");
  if (prefix) {
    const workspace = parseDocument(
      readFileSync(join(workspaceRoot, "pnpm-workspace.yaml"), "utf8"),
    );
    workspace.set("packages", ["contract/*"]);
    writeFileSync(join(project, "pnpm-workspace.yaml"), workspace.toString());
    writeFileSync(
      join(project, "pnpm-lock.yaml"),
      carveWorkspaceLock(readFileSync(join(workspaceRoot, "pnpm-lock.yaml"), "utf8"), prefix),
    );
  }
  // 단독 잠금은 오프라인 재사용한다. 조합에서 추출한 잠금은 새 정책 검증에 레지스트리가 필요하다.
  // 버전은 frozen으로 고정하며 프로젝트 밖 의존성 링크는 만들지 않는다.
  const installed = pnpm(
    ["install", ...(prefix ? [] : ["--offline"]), "--frozen-lockfile", "--ignore-scripts"],
    { cwd: project },
  );
  if (installed.status !== 0)
    throw new Error(`생성기 사본 설치가 실패했다:\n${installed.stdout}${installed.stderr}`);
}
