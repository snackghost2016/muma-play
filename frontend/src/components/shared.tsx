"use client";

import { usePlayerStore, useUIStore } from "@/lib/store";
import type { Track, SimpleUser } from "@/types";
import { Heart, MessageCircle, Repeat2, SkipBack, SkipForward, Play, Pause, Volume2 } from "lucide-react";
import clsx from "clsx";

// ─── Avatar ───
export function Avatar({
  user, size = 36, showOnline = false,
}: {
  user: SimpleUser | { nickname: string; avatar?: string | null; is_online?: boolean };
  size?: number;
  showOnline?: boolean;
}) {
  const initials = user.nickname.slice(0, 2).toUpperCase();
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      {user.avatar ? (
        <img src={user.avatar} alt={user.nickname}
          className="rounded-full object-cover" style={{ width: size, height: size }} />
      ) : (
        <div className="rounded-full bg-muma-accent-soft flex items-center justify-center text-muma-accent font-semibold"
          style={{ width: size, height: size, fontSize: size * 0.33 }}>
          {initials}
        </div>
      )}
      {showOnline && user.is_online && (
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-muma-bg" />
      )}
    </div>
  );
}

// ─── CreationType Badge ───
export function CreationBadge({ type }: { type: string }) {
  const config: Record<string, { label: string; color: string }> = {
    manual: { label: "수동 작곡", color: "bg-muma-teal/20 text-muma-teal" },
    ai: { label: "AI 작곡", color: "bg-muma-accent-soft text-muma-accent" },
    famous: { label: "유명곡", color: "bg-muma-amber/20 text-muma-amber" },
  };
  const c = config[type] || config.manual;
  return (
    <span className={clsx("text-[10px] font-semibold px-2 py-0.5 rounded-full", c.color)}>
      {c.label}
    </span>
  );
}

// ─── Track Card ───
export function TrackCard({
  track, compact = false, showPlay = true, onLike,
}: {
  track: Track;
  compact?: boolean;
  showPlay?: boolean;
  onLike?: (trackId: string) => void;
}) {
  const playTrack = usePlayerStore((s) => s.playTrack);

  return (
    <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-muma-card-hover transition-colors cursor-pointer group"
      onClick={() => playTrack(track)}>
      <div className={clsx(
        "rounded-lg bg-gradient-to-br from-muma-accent to-muma-pink flex items-center justify-center text-white flex-shrink-0",
        compact ? "w-9 h-9 text-sm" : "w-11 h-11"
      )}>
        {track.cover_image ? (
          <img src={track.cover_image} alt="" className="w-full h-full rounded-lg object-cover" />
        ) : (
          <Play size={compact ? 14 : 16} className="opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-muma-text-primary truncate">{track.title}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-xs text-muma-text-muted">{track.artist_name}</span>
          <CreationBadge type={track.creation_type} />
        </div>
      </div>
      <span className="text-xs text-muma-text-muted flex-shrink-0">{track.duration_display}</span>
    </div>
  );
}

// ─── Sidebar Nav Item ───
export function NavItem({
  icon, label, page, badge,
}: {
  icon: React.ReactNode;
  label: string;
  page: string;
  badge?: number;
}) {
  const currentPage = useUIStore((s) => s.currentPage);
  const setPage = useUIStore((s) => s.setPage);
  const active = currentPage === page;

  return (
    <button
      onClick={() => setPage(page as any)}
      className={clsx(
        "w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] transition-all relative",
        active
          ? "bg-muma-accent-soft text-muma-accent font-semibold"
          : "text-muma-text-secondary hover:bg-muma-card-hover"
      )}
    >
      {icon}
      {label}
      {badge && badge > 0 && (
        <span className="ml-auto bg-muma-live text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
          {badge}
        </span>
      )}
    </button>
  );
}

// ─── Player Bar (Global Bottom) ───
export function PlayerBar() {
  const { currentTrack, isPlaying, progress, togglePlay, playNext, playPrev } = usePlayerStore();

  if (!currentTrack) return null;

  return (
    <div className="border-t border-muma-border bg-muma-card px-5 py-2.5 flex items-center gap-4 relative">
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-muma-input">
        <div
          className="h-full bg-gradient-to-r from-muma-accent to-muma-pink transition-[width] duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Track info */}
      <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-muma-accent to-muma-pink flex items-center justify-center text-white flex-shrink-0">
        {currentTrack.cover_image ? (
          <img src={currentTrack.cover_image} alt="" className="w-full h-full rounded-lg object-cover" />
        ) : (
          <span className="text-lg">♪</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-muma-text-primary truncate">{currentTrack.title}</p>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muma-text-muted">{currentTrack.artist_name}</span>
          <CreationBadge type={currentTrack.creation_type} />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-5">
        <button onClick={playPrev} className="text-muma-text-secondary hover:text-muma-text-primary transition-colors">
          <SkipBack size={18} />
        </button>
        <button onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-muma-accent-soft flex items-center justify-center text-muma-text-primary hover:bg-muma-accent/30 transition-colors">
          {isPlaying ? <Pause size={20} /> : <Play size={20} />}
        </button>
        <button onClick={playNext} className="text-muma-text-secondary hover:text-muma-text-primary transition-colors">
          <SkipForward size={18} />
        </button>
      </div>

      {/* Time */}
      <span className="text-xs text-muma-text-muted min-w-[70px] text-right">
        {Math.floor(progress * currentTrack.duration_seconds / 100 / 60)}:
        {String(Math.floor(progress * currentTrack.duration_seconds / 100 % 60)).padStart(2, "0")}
        {" / "}
        {currentTrack.duration_display}
      </span>
    </div>
  );
}
