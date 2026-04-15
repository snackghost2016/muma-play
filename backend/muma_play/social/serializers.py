from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Follow, Post, PostLike, Comment, Conversation, DirectMessage, Notification

User = get_user_model()


class SimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "nickname", "avatar", "is_online"]


# ─── Follow ───
class FollowSerializer(serializers.ModelSerializer):
    follower = SimpleUserSerializer(read_only=True)
    following = SimpleUserSerializer(read_only=True)

    class Meta:
        model = Follow
        fields = ["id", "follower", "following", "created_at"]


# ─── Post ───
class CommentSerializer(serializers.ModelSerializer):
    author = SimpleUserSerializer(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ["id", "author", "content", "parent", "replies", "created_at"]
        read_only_fields = ["id", "author"]

    def get_replies(self, obj):
        if obj.parent is None:
            replies = obj.replies.select_related("author").all()[:5]
            return CommentSerializer(replies, many=True, context=self.context).data
        return []


class PostSerializer(serializers.ModelSerializer):
    author = SimpleUserSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)
    repost_count = serializers.IntegerField(read_only=True)
    is_liked_by_me = serializers.SerializerMethodField()
    attached_track_detail = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            "id", "author", "content", "image",
            "attached_track", "attached_track_detail", "attached_radio",
            "repost_of", "like_count", "comment_count", "repost_count",
            "is_liked_by_me", "created_at",
        ]
        read_only_fields = ["id", "author"]

    def get_is_liked_by_me(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()

    def get_attached_track_detail(self, obj):
        if obj.attached_track:
            from muma_play.music.serializers import TrackSerializer
            return TrackSerializer(obj.attached_track, context=self.context).data
        return None


class PostCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Post
        fields = ["content", "image", "attached_track", "attached_radio", "repost_of"]


# ─── DM ───
class DirectMessageSerializer(serializers.ModelSerializer):
    sender = SimpleUserSerializer(read_only=True)

    class Meta:
        model = DirectMessage
        fields = [
            "id", "sender", "content", "image", "shared_track",
            "is_read", "read_at", "created_at",
        ]
        read_only_fields = ["id", "sender", "is_read", "read_at"]


class ConversationSerializer(serializers.ModelSerializer):
    participants = SimpleUserSerializer(many=True, read_only=True)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ["id", "participants", "last_message", "unread_count", "last_message_at"]

    def get_last_message(self, obj):
        msg = obj.messages.order_by("-created_at").first()
        if msg:
            return DirectMessageSerializer(msg, context=self.context).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get("request")
        if not request:
            return 0
        return obj.messages.filter(is_read=False).exclude(sender=request.user).count()


# ─── Notification ───
class NotificationSerializer(serializers.ModelSerializer):
    actor = SimpleUserSerializer(read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "actor", "notification_type", "target_id", "message", "is_read", "created_at"]
