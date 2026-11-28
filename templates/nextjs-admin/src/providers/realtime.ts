import { io as defaultIo } from "socket.io-client";
import { setSocketAuthentication, type RealtimeSocket } from "@/lib/realtime/channel";

export interface RealtimeOptions {
  url: string;
  locale: () => string;
  fetch?: typeof fetch;
  io?: typeof defaultIo;
  onMeUpdated: () => void;
  onSessionEnded: () => void;
}

/** BFF가 발급한 1회용 티켓으로 socket.io에 붙는다. 티켓·이벤트 본문은 기록하지 않는다(D12). */
export function connectRealtime(options: RealtimeOptions): () => void {
  const { url, locale, fetch: send = globalThis.fetch, io = defaultIo } = options;
  const socket = io(url, {
    transports: ["websocket"],
    autoConnect: false,
    forceNew: true,
  }) as RealtimeSocket;
  let active = true;
  // 새 인증 시도가 이전 티켓 응답을 무효화한다.
  let generation = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const retry = () => {
    if (!active || retryTimer) return;
    generation++;
    socket.disconnect();
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      if (active) socket.connect();
    }, 1000);
  };
  const stop = () => {
    active = false;
    generation++;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = undefined;
    socket.off("me.updated", updated);
    socket.off("session.revoked", ended);
    socket.off("connect_error", failed);
    socket.disconnect();
  };

  setSocketAuthentication(socket, (answer) => {
    const attempt = ++generation;
    const current = () => active && attempt === generation;
    void send("/bff/api/realtime-tickets", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/vnd.api+json",
        "Accept-Language": locale(),
        "Content-Type": "application/vnd.api+json",
      },
      body: JSON.stringify({ data: { type: "realtime-tickets", attributes: {} } }),
    })
      .then(async (response) => {
        if (!current()) return;
        // 세션이 끝났으면 다시 붙지 않고 세션 확인에 넘긴다(Review Focus 5).
        if (response.status === 401) {
          stop();
          options.onSessionEnded();
          return;
        }
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { data: { attributes: { token: string } } };
        if (current()) answer({ ticket: body.data.attributes.token });
      })
      .catch(() => {
        if (!current()) return;
        console.warn("실시간 티켓 발급 실패");
        retry();
      });
  });
  const updated = () => options.onMeUpdated();
  const ended = () => options.onSessionEnded();
  const failed = () => {
    console.warn("실시간 연결 실패");
    // 전송 단절은 socket.io가 다시 붙고(active), 서버 거절만 새 티켓으로 다시 연결한다.
    if (!socket.active) retry();
  };
  socket.on("me.updated", updated);
  socket.on("session.revoked", ended);
  socket.on("connect_error", failed);
  socket.connect();
  return stop;
}
