import axios from "axios";
import { useAuthStore } from "./store";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8001";

// ─── Axios Instance ───
export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor: attach JWT
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: auto-refresh token on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = useAuthStore.getState().refreshToken;
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/token/refresh/`, {
            refresh,
          });
          useAuthStore.getState().setTokens(data.access, data.refresh);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          useAuthStore.getState().logout();
        }
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ───
export const authAPI = {
  login: (username: string, password: string) =>
    api.post("/auth/token/", { username, password }),
  refresh: (refreshToken: string) =>
    api.post("/auth/token/refresh/", { refresh: refreshToken }),
  register: (data: { email: string; username: string; nickname: string; password: string; password_confirm: string }) =>
    api.post("/accounts/register/", data),
};

// ─── Accounts API ───
export const accountsAPI = {
  getMyProfile: () => api.get("/accounts/me/"),
  updateProfile: (data: FormData) => api.patch("/accounts/me/", data, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getUserProfile: (id: string) => api.get(`/accounts/users/${id}/`),
  searchUsers: (q: string) => api.get(`/accounts/search/?q=${q}`),
};

// ─── Social API ───
export const socialAPI = {
  // Feed
  getFeed: (cursor?: string) => api.get("/social/feed/", { params: { cursor } }),

  // Posts
  createPost: (data: FormData) => api.post("/social/posts/", data, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getPost: (id: string) => api.get(`/social/posts/${id}/`),
  deletePost: (id: string) => api.delete(`/social/posts/${id}/`),
  toggleLike: (postId: string) => api.post(`/social/posts/${postId}/like/`),
  getComments: (postId: string) => api.get(`/social/posts/${postId}/comments/`),
  addComment: (postId: string, content: string, parent?: string) =>
    api.post(`/social/posts/${postId}/comments/`, { content, parent }),

  // Follow
  toggleFollow: (userId: string) => api.post(`/social/follow/${userId}/`),
  getFollowers: (userId: string) => api.get(`/social/users/${userId}/followers/`),
  getFollowing: (userId: string) => api.get(`/social/users/${userId}/following/`),

  // DM
  getConversations: () => api.get("/social/dm/"),
  startConversation: (userId: string) => api.post("/social/dm/start/", { user_id: userId }),
  getMessages: (convId: string) => api.get(`/social/dm/${convId}/messages/`),
  sendMessage: (convId: string, data: { content: string; shared_track_id?: string }) =>
    api.post(`/social/dm/${convId}/send/`, data),

  // Notifications
  getNotifications: () => api.get("/social/notifications/"),
  markAllRead: () => api.post("/social/notifications/read/"),

  // Block
  toggleBlock: (userId: string) => api.post(`/social/block/${userId}/`),
};

// ─── Music API ───
export const musicAPI = {
  getTracks: (params?: { creation_type?: string; genre?: string; search?: string; ordering?: string }) =>
    api.get("/music/tracks/", { params }),
  getTrack: (id: string) => api.get(`/music/tracks/${id}/`),
  getPopularTracks: () => api.get("/music/tracks/popular/"),
  getLikedTracks: () => api.get("/music/tracks/liked/"),
  toggleTrackLike: (trackId: string) => api.post(`/music/tracks/${trackId}/like/`),
  recordPlay: (trackId: string, duration: number) =>
    api.post(`/music/tracks/${trackId}/play/`, { duration }),

  // Playlists
  getPlaylists: (userId?: string) => api.get("/music/playlists/", { params: { user_id: userId } }),
  createPlaylist: (data: { title: string; description?: string; is_public?: boolean }) =>
    api.post("/music/playlists/", data),
  getPlaylist: (id: string) => api.get(`/music/playlists/${id}/`),
  updatePlaylist: (id: string, data: Partial<{ title: string; description: string; is_public: boolean }>) =>
    api.patch(`/music/playlists/${id}/`, data),
  deletePlaylist: (id: string) => api.delete(`/music/playlists/${id}/`),
  addToPlaylist: (playlistId: string, trackId: string) =>
    api.post(`/music/playlists/${playlistId}/add/`, { track_id: trackId }),
  removeFromPlaylist: (playlistId: string, entryId: string) =>
    api.delete(`/music/playlists/${playlistId}/entries/${entryId}/`),

  // History
  getHistory: () => api.get("/music/history/"),
};

// ─── Radio API ───
export const radioAPI = {
  getLiveStations: () => api.get("/radio/live/"),
  getStation: (id: string) => api.get(`/radio/stations/${id}/`),
  createStation: (data: { title: string; description?: string; playlist: string }) =>
    api.post("/radio/stations/", data),
  startBroadcast: (stationId: string) => api.post(`/radio/stations/${stationId}/start/`),
  endBroadcast: (stationId: string) => api.post(`/radio/stations/${stationId}/end/`),
  nextTrack: (stationId: string) => api.post(`/radio/stations/${stationId}/next/`),
  joinStation: (stationId: string) => api.post(`/radio/stations/${stationId}/join/`),
  leaveStation: (stationId: string) => api.post(`/radio/stations/${stationId}/leave/`),
  getChatHistory: (stationId: string) => api.get(`/radio/stations/${stationId}/chat/`),
  getSongRequests: (stationId: string) => api.get(`/radio/stations/${stationId}/requests/`),
  requestSong: (stationId: string, trackId: string) =>
    api.post(`/radio/stations/${stationId}/requests/`, { track: trackId }),
  voteSongRequest: (stationId: string, requestId: string) =>
    api.post(`/radio/stations/${stationId}/requests/${requestId}/vote/`),
};

// ─── WebSocket Factory ───
export function createWebSocket(path: string): WebSocket {
  const token = useAuthStore.getState().accessToken;
  const url = `${WS_BASE}/${path}?token=${token}`;
  return new WebSocket(url);
}

export function createDMSocket(conversationId: string) {
  return createWebSocket(`ws/dm/${conversationId}/`);
}

export function createRadioSocket(stationId: string) {
  return createWebSocket(`ws/radio/${stationId}/`);
}

export function createNotificationSocket() {
  return createWebSocket("ws/notifications/");
}
