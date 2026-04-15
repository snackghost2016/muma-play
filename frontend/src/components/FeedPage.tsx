"use client";

import { useState } from "react";
import { useFeed } from "@/hooks";
import { useAuthStore, usePlayerStore } from "@/lib/store";
import { Avatar, TrackCard, CreationBadge } from "./shared";
import { Heart, MessageCircle, Repeat2, Radio } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

export function FeedPage() {
  const { posts, loading, createPost, toggleLike } = useFeed();
  const user = useAuthStore((s) => s.user);
  const [postText, setPostText] = useState("");
  const [posting, setPosting] = useState(false);

  const handlePost = async () => {
    if (!postText.trim() || posting) return;
    setPosting(true);
    try {
      await createPost(postText);
      setPostText("");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="p-6 max-h-[calc(100vh-80px)] overflow-y-auto">
      {/* Composer */}
      {user && (
        <div className="p-4 rounded-2xl border border-muma-border bg-muma-card mb-5">
          <div className="flex gap-3">
            <Avatar user={user} size={38} />
            <div className="flex-1">
              <textarea
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="무슨 음악을 듣고 계신가요?"
                className="w-full bg-transparent border-none outline-none text-muma-text-primary text-sm resize-none min-h-[40px] placeholder:text-muma-text-muted"
                rows={2}
              />
              <div className="flex justify-between items-center mt-2">
                <div className="flex gap-4">
                  <button className="text-xs text-muma-accent opacity-80 hover:opacity-100">🎵 곡 첨부</button>
                  <button className="text-xs text-muma-accent opacity-80 hover:opacity-100">📷 사진</button>
                  <button className="text-xs text-muma-accent opacity-80 hover:opacity-100">📻 라디오</button>
                </div>
                <button
                  onClick={handlePost}
                  disabled={!postText.trim() || posting}
                  className="px-5 py-1.5 rounded-full text-xs font-semibold transition-all disabled:bg-muma-input disabled:text-muma-text-muted bg-muma-accent text-white hover:bg-muma-accent/80"
                >
                  {posting ? "게시 중..." : "게시"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Posts */}
      {loading ? (
        <div className="text-center py-10 text-muma-text-muted">불러오는 중...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-10 text-muma-text-muted">
          아직 포스트가 없습니다. 누군가를 팔로우해보세요!
        </div>
      ) : (
        posts.map((post) => (
          <article key={post.id} className="p-4 rounded-2xl border border-muma-border bg-muma-card mb-3.5 hover:border-muma-border-hover transition-colors">
            {/* Author */}
            <div className="flex gap-3 mb-3">
              <Avatar user={post.author} size={38} />
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-muma-text-primary">{post.author.nickname}</span>
                  <span className="text-xs text-muma-text-muted">
                    · {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ko })}
                  </span>
                </div>
                <p className="text-sm text-muma-text-secondary mt-1 leading-relaxed">{post.content}</p>
              </div>
            </div>

            {/* Attached track */}
            {post.attached_track_detail && (
              <TrackCard track={post.attached_track_detail} />
            )}

            {/* Actions */}
            <div className="flex gap-6 mt-3.5 pt-3 border-t border-muma-border">
              <button
                onClick={() => toggleLike(post.id)}
                className={`flex items-center gap-1.5 text-sm transition-colors ${
                  post.is_liked_by_me ? "text-muma-coral" : "text-muma-text-muted hover:text-muma-coral"
                }`}
              >
                <Heart size={15} fill={post.is_liked_by_me ? "currentColor" : "none"} />
                {post.like_count}
              </button>
              <button className="flex items-center gap-1.5 text-sm text-muma-text-muted hover:text-muma-accent transition-colors">
                <MessageCircle size={15} /> {post.comment_count}
              </button>
              <button className="flex items-center gap-1.5 text-sm text-muma-text-muted hover:text-muma-teal transition-colors">
                <Repeat2 size={15} /> {post.repost_count}
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
