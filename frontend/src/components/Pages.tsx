"use client";

import { useState, useEffect } from "react";
import { useTracks } from "@/hooks";
import { musicAPI, socialAPI, accountsAPI } from "@/lib/api";
import { useAuthStore, useUIStore, usePlayerStore } from "@/lib/store";
import { Avatar, TrackCard, CreationBadge } from "./shared";
import { Search } from "lucide-react";
import type { Track, Playlist, User } from "@/types";

// ═══════════════════════════════════════
//  EXPLORE PAGE
// ═══════════════════════════════════════
export function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [popularTracks, setPopularTracks] = useState<Track[]>([]);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await musicAPI.getPopularTracks();
        setPopularTracks(data.results || data);
      } catch {} finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const { data } = await musicAPI.getTracks({ search: searchQuery });
        setSearchResults(data.results || data);
      } catch {}
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const displayTracks = searchQuery ? searchResults : popularTracks;

  return (
    <div className="p-6 max-h-[calc(100vh-80px)] overflow-y-auto">
      <h1 className="text-xl font-bold text-muma-text-primary mb-1">탐색</h1>
      <p className="text-sm text-muma-text-muted mb-5">무마 크리에이터들의 최신 곡을 만나보세요</p>

      <div className="relative mb-6">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muma-text-muted" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="곡, 아티스트, 태그 검색..."
          className="w-full pl-10 pr-4 py-3 rounded-full border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30"
        />
      </div>

      <h2 className="text-sm font-semibold text-muma-text-secondary mb-3">
        {searchQuery ? "검색 결과" : "인기 곡"}
      </h2>

      {loading ? (
        <div className="text-center py-10 text-muma-text-muted">불러오는 중...</div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {displayTracks.map((track, i) => (
            <div key={track.id} className="flex items-center gap-2.5">
              {!searchQuery && (
                <span className="text-sm font-bold text-muma-text-muted w-6 text-center">{i + 1}</span>
              )}
              <div className="flex-1">
                <TrackCard track={track} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════
//  LIBRARY PAGE
// ═══════════════════════════════════════
export function LibraryPage() {
  const [tab, setTab] = useState<"playlists" | "liked" | "history">("playlists");
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        if (tab === "playlists") {
          const { data } = await musicAPI.getPlaylists();
          setPlaylists(data.results || data);
        } else if (tab === "liked") {
          const { data } = await musicAPI.getLikedTracks();
          setLikedTracks(data.results || data);
        }
      } catch {} finally {
        setLoading(false);
      }
    };
    fetch();
  }, [tab]);

  return (
    <div className="p-6 max-h-[calc(100vh-80px)] overflow-y-auto">
      <h1 className="text-xl font-bold text-muma-text-primary mb-5">내 라이브러리</h1>

      <div className="flex gap-1 border-b border-muma-border mb-5">
        {([["playlists", "플레이리스트"], ["liked", "좋아요"], ["history", "기록"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-2.5 text-[13px] transition-all border-b-2 ${
              tab === key
                ? "text-muma-accent font-semibold border-muma-accent"
                : "text-muma-text-muted border-transparent"
            }`}
          >{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10 text-muma-text-muted">불러오는 중...</div>
      ) : tab === "playlists" ? (
        <div className="grid grid-cols-2 gap-3">
          {playlists.map((pl) => (
            <div key={pl.id} className="bg-muma-card rounded-2xl border border-muma-border overflow-hidden hover:border-muma-border-hover transition-colors cursor-pointer">
              <div className="h-20 bg-gradient-to-br from-muma-accent to-muma-pink" />
              <div className="p-3">
                <p className="text-sm font-semibold text-muma-text-primary">{pl.title}</p>
                <p className="text-[11px] text-muma-text-muted mt-0.5">{pl.track_count}곡 · {pl.total_duration}</p>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "liked" ? (
        <div className="flex flex-col gap-0.5">
          {likedTracks.map((track) => <TrackCard key={track.id} track={track} />)}
        </div>
      ) : (
        <div className="text-center py-10 text-muma-text-muted">재생 기록이 여기에 표시됩니다</div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════
//  PROFILE PAGE
// ═══════════════════════════════════════
export function ProfilePage() {
  const currentUser = useAuthStore((s) => s.user);
  const profileUserId = useUIStore((s) => s.profileUserId);
  const [profile, setProfile] = useState<User | null>(null);
  const [tab, setTab] = useState<"posts" | "tracks" | "playlists">("tracks");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  const isMyProfile = !profileUserId || profileUserId === currentUser?.id;

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        if (isMyProfile) {
          const { data } = await accountsAPI.getMyProfile();
          setProfile(data);
        } else {
          const { data } = await accountsAPI.getUserProfile(profileUserId!);
          setProfile(data);
        }
      } catch {} finally {
        setLoading(false);
      }
    };
    fetch();
  }, [profileUserId, isMyProfile]);

  if (loading || !profile) {
    return <div className="flex items-center justify-center h-full text-muma-text-muted">불러오는 중...</div>;
  }

  return (
    <div className="p-6 max-h-[calc(100vh-80px)] overflow-y-auto">
      {/* Profile header */}
      <div className="flex gap-5 items-center mb-6">
        <Avatar user={profile} size={72} showOnline />
        <div className="flex-1">
          <h1 className="text-[22px] font-bold text-muma-text-primary">{profile.nickname}</h1>
          {profile.bio && <p className="text-sm text-muma-text-secondary mt-1">{profile.bio}</p>}
          <div className="flex gap-5 mt-3 text-sm">
            <span className="text-muma-text-primary">
              <b>{profile.following_count}</b> <span className="text-muma-text-muted">팔로잉</span>
            </span>
            <span className="text-muma-text-primary">
              <b>{profile.follower_count}</b> <span className="text-muma-text-muted">팔로워</span>
            </span>
          </div>
        </div>
        {isMyProfile ? (
          <button className="px-6 py-2 rounded-full border border-muma-accent/30 text-muma-accent text-sm font-semibold hover:bg-muma-accent-soft transition-colors">
            프로필 편집
          </button>
        ) : (
          <button
            onClick={async () => {
              const { data } = await socialAPI.toggleFollow(profile.id);
              setProfile((p) => p ? { ...p, is_followed_by_me: data.following } : null);
            }}
            className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors ${
              profile.is_followed_by_me
                ? "border border-muma-accent/30 text-muma-accent hover:bg-muma-accent-soft"
                : "bg-muma-accent text-white hover:bg-muma-accent/80"
            }`}
          >
            {profile.is_followed_by_me ? "팔로잉" : "팔로우"}
          </button>
        )}
      </div>

      {/* Badges */}
      <div className="flex gap-2 mb-5">
        {profile.is_muma_creator && (
          <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-muma-teal/20 text-muma-teal">무마 크리에이터</span>
        )}
        {profile.is_muma_publisher && (
          <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-muma-amber/20 text-muma-amber">퍼블리셔</span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-muma-border mb-5">
        {([["posts", "포스트"], ["tracks", "곡"], ["playlists", "플레이리스트"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-2.5 text-[13px] transition-all border-b-2 ${
              tab === key ? "text-muma-accent font-semibold border-muma-accent" : "text-muma-text-muted border-transparent"
            }`}
          >{label}</button>
        ))}
      </div>

      <div className="text-center py-10 text-muma-text-muted text-sm">
        {tab === "posts" && "포스트가 여기에 표시됩니다"}
        {tab === "tracks" && "곡이 여기에 표시됩니다"}
        {tab === "playlists" && "플레이리스트가 여기에 표시됩니다"}
      </div>
    </div>
  );
}
