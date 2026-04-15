import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone


class RadioConsumer(AsyncJsonWebsocketConsumer):
    """
    WebSocket for radio broadcast.
    ws://host/ws/radio/<station_id>/

    Client sends:
      {"type": "chat", "content": "안녕하세요!"}
      {"type": "sync_request"}  (클라이언트가 현재 재생 위치 요청)

    Server sends:
      {"type": "chat", "data": {...}}
      {"type": "track_changed", "track": {...}, "index": N}
      {"type": "sync", "track_id": "...", "position": N, "index": N}
      {"type": "listener_joined", ...}
      {"type": "listener_left", ...}
      {"type": "broadcast_ended", ...}
    """

    async def connect(self):
        self.station_id = self.scope["url_route"]["kwargs"]["station_id"]
        self.room_group = f"radio_{self.station_id}"
        user = self.scope.get("user")

        if not user or user.is_anonymous:
            await self.close()
            return

        self.user = user
        await self.channel_layer.group_add(self.room_group, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        await self.channel_layer.group_discard(self.room_group, self.channel_name)

    async def receive_json(self, content):
        msg_type = content.get("type")

        if msg_type == "chat":
            text = content.get("content", "").strip()
            if not text or len(text) > 300:
                return

            # 채팅 메시지 저장
            msg_data = await self.save_chat_message(self.user.id, self.station_id, text)

            await self.channel_layer.group_send(
                self.room_group,
                {"type": "chat_message", "data": msg_data},
            )

        elif msg_type == "sync_request":
            # 현재 재생 위치 전송
            sync_data = await self.get_sync_data(self.station_id)
            await self.send_json({"type": "sync", **sync_data})

    # ── Group message handlers ──

    async def chat_message(self, event):
        await self.send_json({"type": "chat", "data": event["data"]})

    async def track_changed(self, event):
        await self.send_json({
            "type": "track_changed",
            "track": event["track"],
            "index": event["index"],
        })

    async def listener_joined(self, event):
        await self.send_json({
            "type": "listener_joined",
            "user_id": event["user_id"],
            "nickname": event["nickname"],
            "listener_count": event["listener_count"],
        })

    async def listener_left(self, event):
        await self.send_json({
            "type": "listener_left",
            "user_id": event["user_id"],
            "listener_count": event["listener_count"],
        })

    async def broadcast_ended(self, event):
        await self.send_json({"type": "broadcast_ended", "station_id": event["station_id"]})

    # ── DJ commands (서버→클라이언트 전파용) ──

    async def dj_mute_user(self, event):
        await self.send_json({"type": "muted", "user_id": event["user_id"]})

    async def dj_announcement(self, event):
        await self.send_json({"type": "announcement", "content": event["content"]})

    # ── DB helpers ──

    @database_sync_to_async
    def save_chat_message(self, user_id, station_id, content):
        from muma_play.radio.models import RadioChatMessage
        from django.contrib.auth import get_user_model
        User = get_user_model()

        msg = RadioChatMessage.objects.create(
            station_id=station_id, user_id=user_id, content=content,
        )
        user = User.objects.get(id=user_id)
        return {
            "id": str(msg.id),
            "user_id": str(user.id),
            "nickname": user.nickname,
            "content": msg.content,
            "is_system": False,
            "created_at": msg.created_at.isoformat(),
        }

    @database_sync_to_async
    def get_sync_data(self, station_id):
        from muma_play.radio.models import RadioStation
        try:
            station = RadioStation.objects.select_related("current_track").get(id=station_id)
            return {
                "track_id": str(station.current_track.id) if station.current_track else None,
                "track_title": station.current_track.title if station.current_track else None,
                "position": station.current_track_position,
                "index": station.current_track_index,
                "status": station.status,
            }
        except RadioStation.DoesNotExist:
            return {"status": "not_found"}
