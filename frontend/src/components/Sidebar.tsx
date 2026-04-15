"use client";

import { useAuthStore, useUIStore } from "@/lib/store";
import { Avatar, NavItem } from "./shared";
import { Home, Search, Radio, Library, Mail, User } from "lucide-react";

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const unreadDMs = useUIStore((s) => s.unreadDMs);
  const setPage = useUIStore((s) => s.setPage);

  return (
    <aside className="w-[220px] border-r border-muma-border flex flex-col p-3 bg-muma-card flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-3.5 pb-5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-muma-accent to-muma-pink flex items-center justify-center text-white text-sm font-bold">
          ♪
        </div>
        <span className="text-[17px] font-bold text-muma-text-primary tracking-tight">
          MUMA Play
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5">
        <NavItem icon={<Home size={16} />} label="홈 피드" page="home" />
        <NavItem icon={<Search size={16} />} label="탐색" page="explore" />
        <NavItem icon={<Radio size={16} />} label="라디오 방송" page="radio" />
        <NavItem icon={<Library size={16} />} label="내 라이브러리" page="library" />
        <NavItem icon={<Mail size={16} />} label="DM" page="dm" badge={unreadDMs} />
        <NavItem icon={<User size={16} />} label="내 프로필" page="profile" />
      </nav>

      {/* User info */}
      {user && (
        <div className="mt-auto pt-3.5 border-t border-muma-border">
          <button onClick={() => setPage("profile")} className="flex items-center gap-2.5 w-full hover:opacity-80 transition-opacity">
            <Avatar user={user} size={34} showOnline />
            <div className="text-left">
              <p className="text-[13px] font-semibold text-muma-text-primary">{user.nickname}</p>
              <p className="text-[11px] text-muma-text-muted">@{user.nickname}</p>
            </div>
          </button>
        </div>
      )}
    </aside>
  );
}
