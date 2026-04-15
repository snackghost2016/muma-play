"use client";

import { useState, useRef, useEffect } from "react";
import { useRadio } from "@/hooks";
import { radioAPI } from "@/lib/api";
import { useUIStore } from "@/lib/store";
import { Avatar, TrackCard, CreationBadge } from "./shared";
import { Send, Users, SkipBack, SkipForward, Play, Heart, Repeat2 } from "lucide-react";
import type { RadioStation } from "@/types";

function StationCard({ station, onClick }: { station: RadioStation; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full p-4 rounded-2xl border border-muma-border bg-muma-card hover:border-muma-border-hover transition-colors text-left">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2.5 h-2.5 rounded-full bg-muma-live animate-pulse-live" />
        <span className="text-xs font-bold text-muma-live">LIVE</span>
        <span className="text-sm font-semibold text-muma-text-primary">{station.title}</span>
      </div>
      <p className="text-xs text-muma-text-muted mb-2">
        DJ {station.dj_nickname} · 청취자 {station.listener_count}명
      </p>
      {station.current_track_title && (
        <p className="text-xs text-muma-text-secondary">
          🎵 현재 재생: {station.current_track_title} - {station.current_track_artist}
        </p>
      )}
    </button>
  );
}

export function RadioPage() {
  const selectedStation = useUIStore((s) => s.selectedStation);
  const setSelectedStation = useUIStore((s) => s.setSelectedStation);
  const { station, chatMessages, loading, sendChat, requestSync } = useRadio(selectedStation);
  const [chatInput, setChatInput] = useState("");
  const [liveStations, setLiveStations] = useState<RadioStation[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Fetch live stations
  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await radioAPI.getLiveStations();
        setLiveStations(data.results || data);
      } catch {}
    };
    fetch();
  }, []);

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendChat(chatInput.trim());
    setChatInput("");
  };

  const handleJoin = async (stationId: string) => {
    try {
      await radioAPI.joinStation(stationId);
      setSelectedStation(stationId);
    } catch {}
  };

  // Station list view
  if (!selectedStation) {
    return (
      <div className="p-6 max-h-[calc(100vh-80px)] overflow-y-auto">
        <h1 className="text-xl font-bold text-muma-text-primary mb-1">라디오 방송</h1>
        <p className="text-sm text-muma-text-muted mb-6">실시간 라디오를 듣고 채팅에 참여하세요</p>
        {liveStations.length === 0 ? (
          <div className="text-center py-16 text-muma-text-muted">현재 방송 중인 라디오가 없습니다</div>
        ) : (
          <div className="flex flex-col gap-3">
            {liveStations.map((s) => (
              <StationCard key={s.id} station={s} onClick={() => handleJoin(s.id)} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Station detail view
  if (loading || !station) {
    return <div className="flex items-center justify-center h-full text-muma-text-muted">불러오는 중...</div>;
  }

  return (
    <div className="grid grid-cols-[1fr_260px] h-[calc(100vh-80px)]">
      {/* Main area */}
      <div className="flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-muma-border flex items-center gap-2.5">
          <button onClick={() => setSelectedStation(null)} className="text-muma-text-muted hover:text-muma-text-primary text-sm">
            ←
          </button>
          <span className="w-2.5 h-2.5 rounded-full bg-muma-live animate-pulse-live" />
          <span className="text-xs font-bold text-muma-live">LIVE</span>
          <span className="text-[15px] font-semibold text-muma-text-primary">{station.title}</span>
          <span className="ml-auto text-xs text-muma-text-muted flex items-center gap-1">
            <Users size={12} /> {station.listener_count}명
          </span>
        </div>

        {/* Now playing */}
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="w-40 h-40 rounded-2xl bg-gradient-to-br from-muma-bg via-muma-accent to-muma-pink flex items-center justify-center mb-6 shadow-2xl shadow-muma-accent/20">
            <span className="text-5xl text-white">♪</span>
          </div>
          <p className="text-xl font-semibold text-muma-text-primary mb-1">
            {station.current_track_title || "재생 대기 중"}
          </p>
          <p className="text-sm text-muma-text-secondary mb-1">{station.current_track_artist}</p>

          <div className="flex items-center gap-8 mt-6">
            <button className="text-muma-text-secondary hover:text-muma-text-primary"><Heart size={18} /></button>
            <button className="text-muma-text-secondary hover:text-muma-text-primary"><SkipBack size={18} /></button>
            <button className="w-12 h-12 rounded-full bg-muma-accent-soft flex items-center justify-center text-muma-text-primary">
              <Play size={24} />
            </button>
            <button className="text-muma-text-secondary hover:text-muma-text-primary"><SkipForward size={18} /></button>
            <button className="text-muma-text-secondary hover:text-muma-text-primary"><Repeat2 size={18} /></button>
          </div>
        </div>
      </div>

      {/* Chat panel */}
      <div className="border-l border-muma-border flex flex-col">
        <div className="px-4 py-3.5 border-b border-muma-border flex justify-between items-center">
          <span className="text-sm font-semibold text-muma-text-primary">실시간 채팅</span>
          <span className="text-[11px] text-muma-text-muted">{station.listener_count}명</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {chatMessages.map((msg) =>
            msg.is_system ? (
              <div key={msg.id} className="bg-muma-surface px-2.5 py-1.5 rounded-lg border-l-2 border-muma-amber text-[11px] text-muma-text-muted">
                <span className="text-muma-amber font-semibold">시스템</span> {msg.content}
              </div>
            ) : (
              <div key={msg.id} className="text-xs">
                <span className="font-semibold" style={{ color: `hsl(${msg.nickname.charCodeAt(0) * 37 % 360}, 70%, 65%)` }}>
                  {msg.nickname}:
                </span>{" "}
                <span className="text-muma-text-secondary">{msg.content}</span>
              </div>
            )
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="p-2.5 border-t border-muma-border flex gap-1.5 items-center">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
            placeholder="채팅 입력..."
            className="flex-1 px-3 py-2 rounded-full border border-muma-border bg-muma-input text-muma-text-primary text-xs outline-none focus:border-muma-accent/30"
          />
          <button onClick={handleSendChat}
            className="px-3 py-1.5 rounded-full bg-muma-accent text-white text-[11px] font-semibold">
            <Send size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
