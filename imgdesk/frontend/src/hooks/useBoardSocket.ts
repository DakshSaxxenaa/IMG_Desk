import { useEffect } from "react";

export interface BoardEvent {
  type: "issue_updated";
  identifier: string;
  status: string;
  action: string;
}

export function useBoardSocket(appSlug: string, onEvent: (event: BoardEvent) => void) {
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/apps/${appSlug}/board/`);

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data) as BoardEvent;
        if (data.type === "issue_updated") {
          onEvent(data);
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    return () => ws.close();
  }, [appSlug, onEvent]);
}