from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django.db.models import Q, Prefetch
from django.utils import timezone

from .models import (
    Follow, Post, PostLike, Comment, Conversation, DirectMessage,
    Notification, Block,
)
from .serializers import (
    FollowSerializer, PostSerializer, PostCreateSerializer,
    CommentSerializer, ConversationSerializer, DirectMessageSerializer,
    NotificationSerializer,
)

User = get_user_model()


# ═══════════════════════════════════════
#  FEED
# ═══════════════════════════════════════

class FeedView(generics.ListAPIView):
    """GET /api/social/feed/ - 팔로우 기반 타임라인 피드"""
    serializer_class = PostSerializer

    def get_queryset(self):
        user = self.request.user
        following_ids = user.following.values_list("following_id", flat=True)
        blocked_ids = user.blocking.values_list("blocked_id", flat=True)
        return (
            Post.objects
            .filter(Q(author__in=following_ids) | Q(author=user))
            .exclude(author__in=blocked_ids)
            .select_related("author", "attached_track", "attached_radio")
            .prefetch_related("likes", "comments")
        )


# ═══════════════════════════════════════
#  POSTS
# ═══════════════════════════════════════

class PostCreateView(generics.CreateAPIView):
    """POST /api/social/posts/ - 포스트 작성"""
    serializer_class = PostCreateSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class PostDetailView(generics.RetrieveDestroyAPIView):
    """GET/DELETE /api/social/posts/<id>/"""
    serializer_class = PostSerializer
    queryset = Post.objects.select_related("author", "attached_track")
    lookup_field = "id"

    def perform_destroy(self, instance):
        if instance.author != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("본인의 포스트만 삭제할 수 있습니다.")
        instance.delete()


@api_view(["POST", "DELETE"])
@permission_classes([permissions.IsAuthenticated])
def toggle_like(request, post_id):
    """POST/DELETE /api/social/posts/<id>/like/ - 좋아요 토글"""
    try:
        post = Post.objects.get(id=post_id)
    except Post.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    like, created = PostLike.objects.get_or_create(user=request.user, post=post)
    if not created:
        like.delete()
        return Response({"liked": False, "count": post.like_count})

    # 알림 생성
    if post.author != request.user:
        Notification.objects.create(
            recipient=post.author, actor=request.user,
            notification_type=Notification.NotificationType.LIKE,
            target_id=post.id,
            message=f"{request.user.nickname}님이 회원님의 포스트를 좋아합니다.",
        )
    return Response({"liked": True, "count": post.like_count}, status=status.HTTP_201_CREATED)


class CommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/social/posts/<id>/comments/"""
    serializer_class = CommentSerializer

    def get_queryset(self):
        return (
            Comment.objects
            .filter(post_id=self.kwargs["post_id"], parent__isnull=True)
            .select_related("author")
            .prefetch_related(Prefetch("replies", queryset=Comment.objects.select_related("author")))
        )

    def perform_create(self, serializer):
        post = Post.objects.get(id=self.kwargs["post_id"])
        comment = serializer.save(author=self.request.user, post=post)
        if post.author != self.request.user:
            Notification.objects.create(
                recipient=post.author, actor=self.request.user,
                notification_type=Notification.NotificationType.COMMENT,
                target_id=post.id,
                message=f"{self.request.user.nickname}님이 댓글을 남겼습니다.",
            )


# ═══════════════════════════════════════
#  FOLLOW
# ═══════════════════════════════════════

@api_view(["POST", "DELETE"])
@permission_classes([permissions.IsAuthenticated])
def toggle_follow(request, user_id):
    """POST/DELETE /api/social/follow/<user_id>/"""
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    if target == request.user:
        return Response({"error": "자기 자신을 팔로우할 수 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

    follow, created = Follow.objects.get_or_create(follower=request.user, following=target)
    if not created:
        follow.delete()
        return Response({"following": False})

    Notification.objects.create(
        recipient=target, actor=request.user,
        notification_type=Notification.NotificationType.FOLLOW,
        message=f"{request.user.nickname}님이 팔로우했습니다.",
    )
    return Response({"following": True}, status=status.HTTP_201_CREATED)


class FollowerListView(generics.ListAPIView):
    """GET /api/social/users/<id>/followers/"""
    serializer_class = FollowSerializer

    def get_queryset(self):
        return Follow.objects.filter(following_id=self.kwargs["user_id"]).select_related("follower")


class FollowingListView(generics.ListAPIView):
    """GET /api/social/users/<id>/following/"""
    serializer_class = FollowSerializer

    def get_queryset(self):
        return Follow.objects.filter(follower_id=self.kwargs["user_id"]).select_related("following")


# ═══════════════════════════════════════
#  DM (Direct Messages)
# ═══════════════════════════════════════

class ConversationListView(generics.ListAPIView):
    """GET /api/social/dm/ - 내 대화 목록"""
    serializer_class = ConversationSerializer

    def get_queryset(self):
        return (
            self.request.user.conversations
            .prefetch_related("participants", "messages")
            .order_by("-last_message_at")
        )


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def start_conversation(request):
    """POST /api/social/dm/start/ - 대화 시작 또는 기존 대화 반환"""
    target_id = request.data.get("user_id")
    if not target_id:
        return Response({"error": "user_id가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        target = User.objects.get(id=target_id)
    except User.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    # 차단 확인
    if Block.objects.filter(blocker=target, blocked=request.user).exists():
        return Response({"error": "메시지를 보낼 수 없습니다."}, status=status.HTTP_403_FORBIDDEN)

    # 기존 대화방 찾기
    conversation = (
        Conversation.objects
        .filter(participants=request.user)
        .filter(participants=target)
        .first()
    )
    if not conversation:
        conversation = Conversation.objects.create()
        conversation.participants.add(request.user, target)

    return Response(ConversationSerializer(conversation, context={"request": request}).data)


class MessageListView(generics.ListAPIView):
    """GET /api/social/dm/<conversation_id>/messages/ - 메시지 목록"""
    serializer_class = DirectMessageSerializer

    def get_queryset(self):
        conv = Conversation.objects.get(id=self.kwargs["conversation_id"])
        if self.request.user not in conv.participants.all():
            return DirectMessage.objects.none()

        # 읽음 처리
        conv.messages.filter(is_read=False).exclude(sender=self.request.user).update(
            is_read=True, read_at=timezone.now()
        )
        return conv.messages.select_related("sender", "shared_track").order_by("created_at")


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def send_message(request, conversation_id):
    """POST /api/social/dm/<conversation_id>/send/ - 메시지 전송"""
    try:
        conv = Conversation.objects.get(id=conversation_id)
    except Conversation.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    if request.user not in conv.participants.all():
        return Response(status=status.HTTP_403_FORBIDDEN)

    msg = DirectMessage.objects.create(
        conversation=conv,
        sender=request.user,
        content=request.data.get("content", ""),
        shared_track_id=request.data.get("shared_track_id"),
    )
    conv.last_message_at = msg.created_at
    conv.save(update_fields=["last_message_at"])

    # 상대방에게 알림
    recipient = conv.participants.exclude(id=request.user.id).first()
    if recipient:
        Notification.objects.create(
            recipient=recipient, actor=request.user,
            notification_type=Notification.NotificationType.DM,
            target_id=conv.id,
            message=f"{request.user.nickname}님이 메시지를 보냈습니다.",
        )

    return Response(DirectMessageSerializer(msg, context={"request": request}).data, status=status.HTTP_201_CREATED)


# ═══════════════════════════════════════
#  NOTIFICATIONS
# ═══════════════════════════════════════

class NotificationListView(generics.ListAPIView):
    """GET /api/social/notifications/"""
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return self.request.user.notifications.select_related("actor")


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def mark_notifications_read(request):
    """POST /api/social/notifications/read/"""
    request.user.notifications.filter(is_read=False).update(is_read=True)
    return Response({"status": "ok"})


# ═══════════════════════════════════════
#  BLOCK
# ═══════════════════════════════════════

@api_view(["POST", "DELETE"])
@permission_classes([permissions.IsAuthenticated])
def toggle_block(request, user_id):
    """POST/DELETE /api/social/block/<user_id>/"""
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    block, created = Block.objects.get_or_create(blocker=request.user, blocked=target)
    if not created:
        block.delete()
        return Response({"blocked": False})

    # 팔로우 관계도 해제
    Follow.objects.filter(follower=request.user, following=target).delete()
    Follow.objects.filter(follower=target, following=request.user).delete()
    return Response({"blocked": True}, status=status.HTTP_201_CREATED)
