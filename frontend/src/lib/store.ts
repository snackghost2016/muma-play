import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, Track, Conversation } from "@/types";

// ─── Auth Store ───
interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  setTokens: (access: string, refresh: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  isLoggedIn: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setTokens: (access, refresh) => set({ accessToken: access, refreshToken: refresh }),
      setUser: (user) => set({ user }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
      isLoggedIn: () => !!get().accessToken,
    }),
    { name: "muma-auth" }
  )
);

// ─── Player Store ───
interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  progress: number; // 0-100
  volume: number;   // 0-100
  queue: Track[];
  playTrack: (track: Track) => void;
  togglePlay: () => void;
  setProgress: (p: number) => void;
  setVolume: (v: number) => void;
  addToQueue: (track: Track) => void;
  playNext: () => void;
  playPrev: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  progress: 0,
  volume: 80,
  queue: [],
  playTrack: (track) => set({ currentTrack: track, isPlaying: true, progress: 0 }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setProgress: (progress) => set({ progress }),
  setVolume: (volume) => set({ volume }),
  addToQueue: (track) => set((s) => ({ queue: [...s.queue, track] })),
  playNext: () => {
    const { queue, currentTrack } = get();
    if (queue.length === 0) return;
    const idx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : -1;
    const next = queue[(idx + 1) % queue.length];
    if (next) set({ currentTrack: next, isPlaying: true, progress: 0 });
  },
  playPrev: () => {
    const { queue, currentTrack } = get();
    if (queue.length === 0) return;
    const idx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : 0;
    const prev = queue[(idx - 1 + queue.length) % queue.length];
    if (prev) set({ currentTrack: prev, isPlaying: true, progress: 0 });
  },
}));

// ─── UI Store ───
interface UIState {
  currentPage: "home" | "explore" | "radio" | "library" | "dm" | "profile";
  selectedConversation: string | null;
  selectedStation: string | null;
  profileUserId: string | null;
  unreadDMs: number;
  unreadNotifications: number;
  setPage: (page: UIState["currentPage"]) => void;
  setSelectedConversation: (id: string | null) => void;
  setSelectedStation: (id: string | null) => void;
  setProfileUserId: (id: string | null) => void;
  setUnreadDMs: (count: number) => void;
  setUnreadNotifications: (count: number) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentPage: "home",
  selectedConversation: null,
  selectedStation: null,
  profileUserId: null,
  unreadDMs: 0,
  unreadNotifications: 0,
  setPage: (currentPage) => set({ currentPage }),
  setSelectedConversation: (selectedConversation) => set({ selectedConversation }),
  setSelectedStation: (selectedStation) => set({ selectedStation }),
  setProfileUserId: (profileUserId) => set({ profileUserId }),
  setUnreadDMs: (unreadDMs) => set({ unreadDMs }),
  setUnreadNotifications: (unreadNotifications) => set({ unreadNotifications }),
}));
