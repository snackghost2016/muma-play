import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone


class DMConsumer(AsyncJsonWebsocketConsumer):
    """
    WebSocket for real-time DM.
    ws://host/ws/dm/<conversation_id>/
    """

    async def connect(self):
        self.conversation_id = self.scope["url_route"]["kwargs"]["conversation_id"]
        self.room_group = f"dm_{self.conversation_id}"
        user = self.scope.get("user")

        if not user or user.is_anonymous:
            await self.close()
            return

        # 참여자 확인
        is_participant = await self.check_participant(user.id, self.conversation_id)
        if not is_participant:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group, self.channel_name)
        await self.accept()

        # 온라인 상태 업데이트
        await self.set_user_online(user.id, True)
        await self.channel_layer.group_send(
            self.room_group,
            {"type": "user_status", "user_id": str(user.id), "is_online": True},
        )

    async def disconnect(self, code):
        user = self.scope.get("user")
        if user and not user.is_anonymous:
            await self.set_user_online(user.id, False)
            await self.channel_layer.group_send(
                self.room_group,
                {"type": "user_status", "user_id": str(user.id), "is_online": False},
            )
        await self.channel_layer.group_discard(self.room_group, self.channel_name)

    async def receive_json(self, content):
        msg_type = content.get("type", "message")
        user = self.scope["user"]

        if msg_type == "message":
            message = await self.save_message(
                user.id, self.conversation_id,
                content.get("content", ""),
                content.get("shared_track_id"),
            )
            await self.channel_layer.group_send(
                self.room_group,
                {
                    "type": "chat_message",
                    "message": message,
                },
            )

        elif msg_type == "typing":
            await self.channel_layer.group_send(
                self.room_group,
                {
                    "type": "typing_indicator",
                    "user_id": str(user.id),
                    "nickname": user.nickname,
                    "is_typing": content.get("is_typing", True),
                },
            )

        elif msg_type == "read":
            await self.mark_read(user.id, self.conversation_id)
            await self.channel_layer.group_send(
                self.room_group,
                {"type": "messages_read", "user_id": str(user.id)},
            )

    # ── Handlers for group_send ──

    async def chat_message(self, event):
        await self.send_json({"type": "message", "data": event["message"]})

    async def typing_indicator(self, event):
        await self.send_json({
            "type": "typing",
            "user_id": event["user_id"],
            "nickname": event["nickname"],
            "is_typing": event["is_typing"],
        })

    async def messages_read(self, event):
        await self.send_json({"type": "read", "user_id": event["user_id"]})

    async def user_status(self, event):
        await self.send_json({
            "type": "status",
            "user_id": event["user_id"],
            "is_online": event["is_online"],
        })

    # ── DB helpers ──

    @database_sync_to_async
    def check_participant(self, user_id, conversation_id):
        from muma_play.social.models import Conversation
        return Conversation.objects.filter(
            id=conversation_id, participants__id=user_id
        ).exists()

    @database_sync_to_async
    def save_message(self, user_id, conversation_id, content, shared_track_id=None):
        from muma_play.social.models import DirectMessage, Conversation
        from django.contrib.auth import get_user_model
        User = get_user_model()

        msg = DirectMessage.objects.create(
            conversation_id=conversation_id,
            sender_id=user_id,
            content=content,
            shared_track_id=shared_track_id,
        )
        Conversation.objects.filter(id=conversation_id).update(last_message_at=msg.created_at)

        sender = User.objects.get(id=user_id)
        return {
            "id": str(msg.id),
            "sender": {"id": str(sender.id), "nickname": sender.nickname},
            "content": msg.content,
            "shared_track_id": str(msg.shared_track_id) if msg.shared_track_id else None,
            "created_at": msg.created_at.isoformat(),
        }

    @database_sync_to_async
    def mark_read(self, user_id, conversation_id):
        from muma_play.social.models import DirectMessage
        DirectMessage.objects.filter(
            conversation_id=conversation_id, is_read=False
        ).exclude(sender_id=user_id).update(is_read=True, read_at=timezone.now())

    @database_sync_to_async
    def set_user_online(self, user_id, is_online):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        User.objects.filter(id=user_id).update(
            is_online=is_online,
            last_seen=timezone.now() if not is_online else None,
        )


class NotificationConsumer(AsyncJsonWebsocketConsumer):
    """
    WebSocket for real-time notifications.
    ws://host/ws/notifications/
    """

    async def connect(self):
        user = self.scope.get("user")
        if not user or user.is_anonymous:
            await self.close()
            return

        self.room_group = f"notifications_{user.id}"
        await self.channel_layer.group_add(self.room_group, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if hasattr(self, "room_group"):
            await self.channel_layer.group_discard(self.room_group, self.channel_name)

    async def send_notification(self, event):
        await self.send_json({"type": "notification", "data": event["data"]})
