"use client";

import dynamic from "next/dynamic";

// E2E_FIXTURES=1 빌드에만 있는 페이지다(next.config.ts pageExtensions). admin-entry.tsx와 같이 서버에서 그리지 않는다.
const FixtureApp = dynamic(() => import("../fixture-app"), { ssr: false });

export default function Page() {
  return <FixtureApp />;
}
