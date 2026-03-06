import { useEffect, useState, useRef } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useAlertStore } from "../store/useAlertStore";

export default function useWebSocket() {
  const token = useAuthStore((state) => state.accessToken);
  const updateLivePrice = useAlertStore((state) => state.updateLivePrice);
  const addAlert = useAlertStore((state) => state.addAlert);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const reconnectTimeoutRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setConnectionStatus("disconnected");
      return;
    }

    let socket;

    const connect = () => {
      setConnectionStatus("connecting");

      socket = new WebSocket(
        `ws://127.0.0.1:8000/ws/alerts/?token=${token}`
      );

      socket.onopen = () => {
        setConnectionStatus("connected");
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        // Filter out system messages
        if (data.type === "connected" || data.type === "ping" || data.type === "pong") {
          return;
        }

        // Route messages: live updates go to livePrices, personal alerts to alerts
        if (data.is_live_update) {
          updateLivePrice(data);
        } else {
          addAlert(data);
        }
      };

      socket.onerror = () => {
        setConnectionStatus("error");
      };

      socket.onclose = () => {
        setConnectionStatus("disconnected");
        reconnectTimeoutRef.current = setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socket) {
        socket.close();
      }
    };
  }, [token, updateLivePrice, addAlert]);

  return { connectionStatus };
}
