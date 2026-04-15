from django.conf import settings
from django.db import models
from muma_play.core.models import TimeStampedModel


class Follow(TimeStampedModel):
    """팔로우/팔로워 관계"""
    follower = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="following"
    )
    following = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="followers"
    )

    class Meta:
        db_table = "follows"
        unique_together = ("follower", "following")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.follower} → {self.following}"


class Post(TimeStampedModel):
    """사용자 포스트 (피드)"""
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="posts"
    )
    content = models.TextField(max_length=500)
    image = models.ImageField(upload_to="posts/%Y/%m/", blank=True)

    # 곡 첨부 (무마 트랙 또는 내부 트랙)
    attached_track = models.ForeignKey(
        "music.Track", on_delete=models.SET_NULL, null=True, blank=True, related_name="posts"
    )

    # 라디오 방송 공유
    attached_radio = models.ForeignKey(
        "radio.RadioStation", on_delete=models.SET_NULL, null=True, blank=True, related_name="posts"
    )

    # 리포스트
    repost_of = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True, related_name="reposts"
    )

    class Meta:
        db_table = "posts"
        ordering = ["-created_at"]

    @property
    def like_count(self):
        return self.likes.count()

    @property
    def comment_count(self):
        return self.comments.count()

    @property
    def repost_count(self):
        return self.reposts.count()


class PostLike(TimeStampedModel):
    """포스트 좋아요"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="post_likes"
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="likes")

    class Meta:
        db_table = "post_likes"
        unique_together = ("user", "post")


class Comment(TimeStampedModel):
    """포스트 댓글 (1단계 대댓글 지원)"""
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comments"
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    parent = models.ForeignKey(
        "self", on_delete=models.CASCADE, null=True, blank=True, related_name="replies"
    )
    content = models.TextField(max_length=300)

    class Meta:
        db_table = "comments"
        ordering = ["created_at"]


class Conversation(TimeStampedModel):
    """DM 대화방 (1:1)"""
    participants = models.ManyToManyField(
        settings.AUTH_USER_MODEL, related_name="conversations"
    )
    last_message_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "conversations"
        ordering = ["-last_message_at"]


class DirectMessage(TimeStampedModel):
    """DM 메시지"""
    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name="messages"
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages"
    )
    content = models.TextField(max_length=2000, blank=True)
    image = models.ImageField(upload_to="dm/%Y/%m/", blank=True)

    # 곡 공유
    shared_track = models.ForeignKey(
        "music.Track", on_delete=models.SET_NULL, null=True, blank=True
    )

    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "direct_messages"
        ordering = ["created_at"]


class Notification(TimeStampedModel):
    """알림"""
    class NotificationType(models.TextChoices):
        FOLLOW = "follow", "새 팔로워"
        LIKE = "like", "좋아요"
        COMMENT = "comment", "댓글"
        DM = "dm", "다이렉트 메시지"
        RADIO = "radio", "라디오 방송"
        REPOST = "repost", "리포스트"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="actions"
    )
    notification_type = models.CharField(max_length=20, choices=NotificationType.choices)
    target_id = models.UUIDField(null=True, blank=True, help_text="관련 객체 ID (포스트, 대화방 등)")
    message = models.CharField(max_length=200)
    is_read = models.BooleanField(default=False)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at"]


class Block(TimeStampedModel):
    """사용자 차단"""
    blocker = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="blocking"
    )
    blocked = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="blocked_by"
    )

    class Meta:
        db_table = "blocks"
        unique_together = ("blocker", "blocked")
