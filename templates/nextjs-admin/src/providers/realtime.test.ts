import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TestSocket } from "../lib/realtime/test-socket";
import { connectRealtime } from "./realtime";

const ticket = (status: number) =>
  new Response(
    JSON.stringify(
      status === 201
        ? { data: { type: "realtime-tickets", id: "t1", attributes: { token: "ticket-1" } } }
        : { errors: [{ code: status === 401 ? "auth.unauthenticated" : "internal.unexpected" }] },
    ),
    { status, headers: { "Content-Type": "application/vnd.api+json" } },
  );

function setup(statuses: number[] = [201]) {
  const socket = new TestSocket();
  const io = vi.fn(() => socket);
  const fetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    ticket(statuses.shift() ?? 201),
  );
  const onMeUpdated = vi.fn();
  const onSessionEnded = vi.fn();
  const stop = connectRealtime({
    url: "http://realtime.test",
    locale: () => "en",
    fetch: fetch as typeof globalThis.fetch,
    io: io as unknown as typeof import("socket.io-client").io,
    onMeUpdated,
    onSessionEnded,
  });
  // socket.io는 연결할 때마다 auth 콜백으로 인증값을 받는다.
  const authenticate = () =>
    new Promise<object>((resolve) => {
      socket.auth(resolve);
    });
  return { socket, io, fetch, onMeUpdated, onSessionEnded, stop, authenticate };
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("티켓을 받아 ticket으로 인증하고 me.updated에 onMeUpdated를 부른다", async () => {
  const { socket, io, fetch, onMeUpdated, authenticate } = setup();
  expect(io).toHaveBeenCalledWith("http://realtime.test", {
    transports: ["websocket"],
    autoConnect: false,
    forceNew: true,
  });
  expect(socket.connect).toHaveBeenCalledTimes(1);
  expect(await authenticate()).toEqual({ ticket: "ticket-1" });
  const [input, init] = fetch.mock.calls[0]!;
  expect(String(input)).toBe("/bff/api/realtime-tickets");
  expect(init?.method).toBe("POST");
  expect(init?.credentials).toBe("same-origin");
  expect(new Headers(init?.headers).get("Accept-Language")).toBe("en");
  expect(JSON.parse(String(init?.body))).toEqual({
    data: { type: "realtime-tickets", attributes: {} },
  });
  socket.fire("connect");
  socket.fire("me.updated", { data: {} });
  expect(onMeUpdated).toHaveBeenCalledTimes(1);
});

it("티켓 발급이 401이면 다시 연결하지 않고 세션 확인으로 넘긴다", async () => {
  vi.useFakeTimers();
  const { socket, fetch, onSessionEnded } = setup([401]);
  socket.auth(() => {
    throw new Error("401 티켓으로 인증하면 안 된다");
  });
  await vi.waitFor(() => expect(onSessionEnded).toHaveBeenCalledTimes(1));
  await vi.advanceTimersByTimeAsync(5000);
  socket.fire("connect_error", new Error("rejected"));
  await vi.advanceTimersByTimeAsync(5000);
  expect(onSessionEnded).toHaveBeenCalledTimes(1);
  expect(socket.connect).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("연결 거절은 1초 뒤 새 티켓으로 한 번 다시 붙는다", async () => {
  vi.useFakeTimers();
  const { socket, fetch, authenticate } = setup([201, 201]);
  await authenticate();
  // 두 번 거절이 겹쳐도 예약은 하나다.
  socket.fire("connect_error", new Error("auth.realtime_ticket_invalid"));
  socket.fire("connect_error", new Error("auth.realtime_ticket_invalid"));
  await vi.advanceTimersByTimeAsync(999);
  expect(socket.connect).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(socket.connect).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(5000);
  expect(socket.connect).toHaveBeenCalledTimes(2);
  expect(await authenticate()).toEqual({ ticket: "ticket-1" });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("티켓 발급이 5xx면 1초 뒤 다시 연결한다", async () => {
  vi.useFakeTimers();
  const { socket, fetch, onSessionEnded } = setup([503, 201]);
  const answer = vi.fn();
  socket.auth(answer);
  await vi.advanceTimersByTimeAsync(1000);
  expect(socket.connect).toHaveBeenCalledTimes(2);
  expect(answer).not.toHaveBeenCalled();
  expect(onSessionEnded).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("session.revoked는 onSessionEnded를 부른다", () => {
  const { socket, onSessionEnded } = setup();
  socket.fire("session.revoked", { data: {} });
  expect(onSessionEnded).toHaveBeenCalledTimes(1);
});

it("해제하면 처리기를 떼고 연결을 끊는다", async () => {
  vi.useFakeTimers();
  const { socket, onMeUpdated, onSessionEnded, stop } = setup();
  socket.fire("connect_error", new Error("rejected"));
  stop();
  expect(socket.disconnect).toHaveBeenCalled();
  for (const [event, listeners] of socket.listeners) expect(listeners.size, event).toBe(0);
  socket.fire("me.updated", { data: {} });
  socket.fire("session.revoked", { data: {} });
  await vi.advanceTimersByTimeAsync(5000);
  expect(socket.connect).toHaveBeenCalledTimes(1);
  expect(onMeUpdated).not.toHaveBeenCalled();
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it("서버가 끊으면 새 티켓으로 다시 연결하고, 전송 단절은 socket.io에 맡긴다", async () => {
  vi.useFakeTimers();
  const { socket, fetch, onSessionEnded, stop } = setup([201, 401]);
  socket.fire("disconnect", "transport close");
  await vi.advanceTimersByTimeAsync(5000);
  expect(socket.connect).toHaveBeenCalledTimes(1);
  socket.fire("disconnect", "io server disconnect");
  await vi.advanceTimersByTimeAsync(1000);
  expect(socket.connect).toHaveBeenCalledTimes(2);
  // 다시 붙을 때 세션이 끝났으면 티켓 401로 세션 확인에 넘긴다.
  socket.auth(() => {});
  socket.auth(() => {});
  await vi.waitFor(() => expect(onSessionEnded).toHaveBeenCalledTimes(1));
  expect(fetch).toHaveBeenCalledTimes(2);
  stop();
});

it("실패가 이어지면 다시 연결 간격을 30초까지 두 배로 늘리고 연결되면 1초로 돌린다", async () => {
  vi.useFakeTimers();
  const { socket } = setup();
  const reject = async (delay: number) => {
    const before = socket.connect.mock.calls.length;
    socket.fire("connect_error", new Error("rejected"));
    await vi.advanceTimersByTimeAsync(delay - 1);
    expect(socket.connect, `${delay}ms 전`).toHaveBeenCalledTimes(before);
    await vi.advanceTimersByTimeAsync(1);
    expect(socket.connect, `${delay}ms`).toHaveBeenCalledTimes(before + 1);
  };
  for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) await reject(delay);
  socket.fire("connect");
  await reject(1000);
});
