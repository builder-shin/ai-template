"use client";

import dynamic from "next/dynamic";

// ra-core는 브라우저 라우터와 localStorage를 쓰므로 서버에서 그리지 않는다.
const AdminApp = dynamic(() => import("./admin-app"), { ssr: false });

export function AdminEntry({ realtimeUrl }: { realtimeUrl: string }) {
  return <AdminApp realtimeUrl={realtimeUrl} />;
}
