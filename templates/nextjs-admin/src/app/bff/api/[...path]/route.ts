import "server-only";
import type { NextRequest } from "next/server";
import { handleApi } from "@/bff/api";

type Context = { params: Promise<{ path: string[] }> };

const handle = async (request: NextRequest, { params }: Context) =>
  handleApi(request, (await params).path);

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
