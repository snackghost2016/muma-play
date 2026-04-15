// ─── User ───
export interface User {
  id: string;
  nickname: string;
  bio: string;
  avatar: string | null;
  preferred_genres: string[];
  is_online: boolean;
  last_seen: string | null;
  is_muma_creator: boolean;
  is_muma_publisher: boolean;
  follower_count: number;
  following_count: number;
  is_followed_by_me: boolean;
}

export interface SimpleUser {
  id: string;
  nickname: string;
  avatar: string | null;
  is_online: boolean;
}

// ─── Auth ───
export interface TokenPair {
  access: string;
  refresh: string;
}

// ─── Track ───
export type CreationType = "manual" | "ai" | "famous";

export interface Track {
  id: string;
  title: string;
  artist_name: string;
  artist_user: string | null;
  creation_type: CreationType;
  creation_type_display: string;
  source: "muma" | "external";
  audio_url: string;
  duration_seconds: number;
  duration_display: string;
  cover_image: string | null;
  genre: string;
  tags: string[];
  play_count: number;
  like_count: number;
  is_liked_by_me: boolean;
  created_at: string;
}

// ─── Playlist ───
export interface Playlist {
  id: string;
  owner: string;
  owner_nickname: string;
  title: string;
  description: string;
  cover_image: string | null;
  is_public: boolean;
  track_count: number;
  total_duration: string;
  entries?: PlaylistEntry[];
  created_at: string;
}

export interface PlaylistEntry {
  id: string;
  track: Track;
  order: number;
}

// ─── Post ───
export interface Post {
  id: string;
  author: SimpleUser;
  content: string;
  image: string | null;
  attached_track: string | null;
  attached_track_detail: Track | null;
  attached_radio: string | null;
  repost_of: string | null;
  like_count: number;
  comment_count: number;
  repost_count: number;
  is_liked_by_me: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  author: SimpleUser;
  content: string;
  parent: string | null;
  replies: Comment[];
  created_at: string;
}

// ─── DM ───
export interface Conversation {
  id: string;
  participants: SimpleUser[];
  last_message: DirectMessage | null;
  unread_count: number;
  last_message_at: string;
}

export interface DirectMessage {
  id: string;
  sender: SimpleUser;
  content: string;
  image: string | null;
  shared_track: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

// ─── Radio ───
export interface RadioStation {
  id: string;
  dj: string;
  dj_nickname: string;
  dj_avatar: string | null;
  title: string;
  description: string;
  cover_image: string | null;
  playlist: string | null;
  status: "live" | "ended" | "scheduled";
  started_at: string | null;
  current_track: string | null;
  current_track_title: string | null;
  current_track_artist: string | null;
  current_track_position: number;
  current_track_index: number;
  listener_count: number;
  chat_enabled: boolean;
  allow_song_requests: boolean;
}

export interface RadioChatMessage {
  id: string;
  user: string;
  nickname: string;
  content: string;
  is_system: boolean;
  created_at: string;
}

// ─── Notification ───
export type NotificationType = "follow" | "like" | "comment" | "dm" | "radio" | "repost";

export interface Notification {
  id: string;
  actor: SimpleUser;
  notification_type: NotificationType;
  target_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}
