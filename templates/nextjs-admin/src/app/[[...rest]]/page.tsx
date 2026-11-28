import { connection } from "next/server";
import { getEnv } from "@/lib/env";
import { AdminEntry } from "../admin-entry";

export default async function Page() {
  // 실시간 주소는 빌드가 아니라 실행 환경에서 읽는다(D12).
  await connection();
  return <AdminEntry realtimeUrl={getEnv().NEXT_PUBLIC_REALTIME_URL} />;
}
