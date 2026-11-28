import "server-only";
import { createSession, currentSession, deleteSession } from "@/bff/session";

export const GET = currentSession;
export const POST = createSession;
export const DELETE = deleteSession;
