import { useState, useEffect, useRef, useCallback } from "react";
import { socialAPI, musicAPI, radioAPI, createDMSocket, createRadioSocket, createNotificationSocket } from "@/lib/api";
import { useAuthStore, usePlayerStore, useUIStore } from "@/lib/store";
import type { Post, Conversation, DirectMessage, Track, RadioStation, RadioChatMessage } from "@/types";

// ─── Generic WebSocket Hook ───
export function useWebSocket(url: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!url) return;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => setIsConnected(false);
    ws.onmessage = (e) => {
      try { setLastMessage(JSON.parse(e.data)); } catch {}
    };

    return () => { ws.close(); };
  }, [url]);

  const send = useCallback((data: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  return { lastMessage, isConnected, send };
}

// ─── Feed Hook ───
export function useFeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeed = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await socialAPI.getFeed();
      setPosts(data.results || data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  const createPost = async (content: string, trackId?: string) => {
    const formData = new FormData();
    formData.append("content", content);
    if (trackId) formData.append("attached_track", trackId);
    const { data } = await socialAPI.createPost(formData);
    setPosts((prev) => [data, ...prev]);
    return data;
  };

  const toggleLike = async (postId: string) => {
    const { data } = await socialAPI.toggleLike(postId);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, is_liked_by_me: data.liked, like_count: data.count }
          : p
      )
    );
  };

  return { posts, loading, error, fetchFeed, createPost, toggleLike };
}

// ─── DM Hook ───
export function useDM() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const selectedConv = useUIStore((s) => s.selectedConversation);
  const wsRef = useRef<WebSocket | null>(null);

  // Fetch conversation list
  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await socialAPI.getConversations();
      setConversations(data.results || data);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  // Fetch messages when conversation selected
  useEffect(() => {
    if (!selectedConv) return;
    const fetchMessages = async () => {
      const { data } = await socialAPI.getMessages(selectedConv);
      setMessages(data.results || data);
    };
    fetchMessages();

    // Connect WebSocket
    const ws = createDMSocket(selectedConv);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "message") {
          setMessages((prev) => [...prev, msg.data]);
        }
      } catch {}
    };

    return () => { ws.close(); };
  }, [selectedConv]);

  const sendMessage = useCallback(async (content: string, sharedTrackId?: string) => {
    if (!selectedConv) return;
    // Send via WebSocket for real-time
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "message",
        content,
        shared_track_id: sharedTrackId || null,
      }));
    } else {
      // Fallback to REST
      await socialAPI.sendMessage(selectedConv, { content, shared_track_id: sharedTrackId });
    }
  }, [selectedConv]);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "typing", is_typing: isTyping }));
    }
  }, []);

  return { conversations, messages, loading, fetchConversations, sendMessage, sendTyping };
}

// ─── Radio Hook ───
export function useRadio(stationId: string | null) {
  const [station, setStation] = useState<RadioStation | null>(null);
  const [chatMessages, setChatMessages] = useState<RadioChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!stationId) return;

    const fetchStation = async () => {
      try {
        setLoading(true);
        const { data } = await radioAPI.getStation(stationId);
        setStation(data);
        const chatRes = await radioAPI.getChatHistory(stationId);
        setChatMessages((chatRes.data.results || chatRes.data).reverse());
      } catch {} finally {
        setLoading(false);
      }
    };
    fetchStation();

    // Connect WebSocket
    const ws = createRadioSocket(stationId);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        switch (msg.type) {
          case "chat":
            setChatMessages((prev) => [...prev, msg.data]);
            break;
          case "track_changed":
            setStation((prev) => prev ? {
              ...prev,
              current_track: msg.track.id,
              current_track_title: msg.track.title,
              current_track_artist: msg.track.artist,
              current_track_index: msg.index,
              current_track_position: 0,
            } : null);
            break;
          case "listener_joined":
          case "listener_left":
            setStation((prev) => prev ? { ...prev, listener_count: msg.listener_count } : null);
            break;
          case "broadcast_ended":
            setStation((prev) => prev ? { ...prev, status: "ended" } : null);
            break;
        }
      } catch {}
    };

    return () => { ws.close(); };
  }, [stationId]);

  const sendChat = useCallback((content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "chat", content }));
    }
  }, []);

  const requestSync = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "sync_request" }));
    }
  }, []);

  return { station, chatMessages, loading, sendChat, requestSync };
}

// ─── Tracks Hook ───
export function useTracks(params?: { creation_type?: string; genre?: string; search?: string }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const { data } = await musicAPI.getTracks(params);
        setTracks(data.results || data);
      } catch {} finally {
        setLoading(false);
      }
    };
    fetch();
  }, [params?.creation_type, params?.genre, params?.search]);

  return { tracks, loading };
}

// ─── Notification WebSocket Hook ───
export function useNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const setUnread = useUIStore((s) => s.setUnreadNotifications);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const { data } = await socialAPI.getNotifications();
        const list = data.results || data;
        setNotifications(list);
        setUnread(list.filter((n: any) => !n.is_read).length);
      } catch {}
    };
    fetchInitial();

    // WebSocket for live notifications
    const ws = createNotificationSocket();
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "notification") {
          setNotifications((prev) => [msg.data, ...prev]);
          setUnread((prev: number) => prev + 1);
        }
      } catch {}
    };

    return () => { ws.close(); };
  }, []);

  const markAllRead = async () => {
    await socialAPI.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
  };

  return { notifications, markAllRead };
}
