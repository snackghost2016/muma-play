"use client";

import { useState, useRef, useEffect } from "react";
import { useDM } from "@/hooks";
import { useAuthStore, useUIStore } from "@/lib/store";
import { Avatar } from "./shared";
import { Send, Music, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

export function DMPage() {
  const { conversations, messages, loading, sendMessage, sendTyping } = useDM();
  const selectedConv = useUIStore((s) => s.selectedConversation);
  const setSelectedConv = useUIStore((s) => s.setSelectedConversation);
  const currentUser = useAuthStore((s) => s.user);
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<NodeJS.Timeout>();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput("");
  };

  const handleTyping = (value: string) => {
    setInput(value);
    sendTyping(true);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => sendTyping(false), 1000);
  };

  // Find other participant in conversation
  const getOtherUser = (conv: typeof conversations[0]) => {
    return conv.participants.find((p) => p.id !== currentUser?.id) || conv.participants[0];
  };

  const filteredConvs = searchQuery
    ? conversations.filter((c) => getOtherUser(c).nickname.includes(searchQuery))
    : conversations;

  const selectedConversation = conversations.find((c) => c.id === selectedConv);

  return (
    <div className="grid grid-cols-[240px_1fr] h-[calc(100vh-80px)]">
      {/* Conversation list */}
      <div className="border-r border-muma-border flex flex-col">
        <div className="p-4 border-b border-muma-border">
          <h2 className="text-base font-semibold text-muma-text-primary mb-3">메시지</h2>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muma-text-muted" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="대화 검색..."
              className="w-full pl-8 pr-3 py-2 rounded-full border border-muma-border bg-muma-input text-muma-text-primary text-xs outline-none focus:border-muma-accent/30"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5">
          {filteredConvs.map((conv) => {
            const other = getOtherUser(conv);
            const isSelected = conv.id === selectedConv;
            return (
              <button
                key={conv.id}
                onClick={() => setSelectedConv(conv.id)}
                className={`w-full flex items-center gap-2.5 p-3 rounded-xl transition-colors mb-0.5 ${
                  isSelected ? "bg-muma-accent-soft" : "hover:bg-muma-card-hover"
                }`}
              >
                <Avatar user={other} size={40} showOnline />
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] font-semibold text-muma-text-primary">{other.nickname}</span>
                    <span className="text-[10px] text-muma-text-muted">
                      {conv.last_message_at && formatDistanceToNow(new Date(conv.last_message_at), { locale: ko })}
                    </span>
                  </div>
                  <p className="text-[11px] text-muma-text-muted truncate mt-0.5">
                    {conv.last_message?.content || "대화를 시작해보세요"}
                  </p>
                </div>
                {conv.unread_count > 0 && (
                  <span className="bg-muma-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {conv.unread_count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat area */}
      {selectedConversation ? (
        <div className="flex flex-col">
          {/* Header */}
          <div className="px-5 py-3 border-b border-muma-border flex items-center gap-3">
            <Avatar user={getOtherUser(selectedConversation)} size={34} showOnline />
            <div>
              <p className="text-sm font-semibold text-muma-text-primary">
                {getOtherUser(selectedConversation).nickname}
              </p>
              <p className={`text-[11px] ${getOtherUser(selectedConversation).is_online ? "text-green-500" : "text-muma-text-muted"}`}>
                {getOtherUser(selectedConversation).is_online ? "온라인" : "오프라인"}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-2">
            {messages.map((msg) => {
              const isMine = msg.sender.id === currentUser?.id;
              return (
                <div key={msg.id} className={`flex flex-col max-w-[75%] ${isMine ? "self-end items-end" : "self-start items-start"}`}>
                  <div className={`px-3.5 py-2.5 text-[13px] leading-relaxed text-muma-text-primary rounded-2xl ${
                    isMine
                      ? "bg-muma-accent-soft border border-muma-accent/20 rounded-tr-sm"
                      : "bg-muma-surface border border-muma-border rounded-tl-sm"
                  }`}>
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-muma-text-muted mt-1 px-1">
                    {new Date(msg.created_at).toLocaleTimeString("ko", { hour: "2-digit", minute: "2-digit" })}
                    {isMine && msg.is_read && " ✓"}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-5 py-3 border-t border-muma-border flex items-center gap-2.5">
            <button className="text-muma-text-muted hover:text-muma-accent transition-colors">
              <Music size={18} />
            </button>
            <input
              value={input}
              onChange={(e) => handleTyping(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="메시지를 입력하세요..."
              className="flex-1 px-4 py-2.5 rounded-full border border-muma-border bg-muma-input text-muma-text-primary text-[13px] outline-none focus:border-muma-accent/30"
            />
            <button onClick={handleSend}
              className="px-4 py-2 rounded-full bg-muma-accent text-white text-xs font-semibold hover:bg-muma-accent/80 transition-colors">
              <Send size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center text-muma-text-muted">
          대화를 선택해주세요
        </div>
      )}
    </div>
  );
}
