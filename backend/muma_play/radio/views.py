from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.utils import timezone
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import RadioStation, RadioListener, RadioChatMessage, SongRequest
from .serializers import (
    RadioStationSerializer, RadioStationCreateSerializer,
    RadioChatMessageSerializer, SongRequestSerializer,
)


# ═══════════════════════════════════════
#  STATIONS
# ═══════════════════════════════════════

class LiveStationsView(generics.ListAPIView):
    """GET /api/radio/live/ - 현재 방송 중인 라디오 목록"""
    serializer_class = RadioStationSerializer

    def get_queryset(self):
        return (
            RadioStation.objects
            .filter(status=RadioStation.Status.LIVE)
            .select_related("dj", "current_track")
            .order_by("-started_at")
        )


class StationDetailView(generics.RetrieveAPIView):
    """GET /api/radio/stations/<id>/ - 방송 상세"""
    serializer_class = RadioStationSerializer
    queryset = RadioStation.objects.select_related("dj", "current_track")
    lookup_field = "id"


class CreateStationView(generics.CreateAPIView):
    """POST /api/radio/stations/ - 방송 개설"""
    serializer_class = RadioStationCreateSerializer

    def perform_create(self, serializer):
        station = serializer.save(dj=self.request.user)
        return station


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def start_broadcast(request, station_id):
    """POST /api/radio/stations/<id>/start/ - 방송 시작"""
    try:
        station = RadioStation.objects.get(id=station_id, dj=request.user)
    except RadioStation.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    if station.status == RadioStation.Status.LIVE:
        return Response({"error": "이미 방송 중입니다."}, status=status.HTTP_400_BAD_REQUEST)

    if not station.playlist or station.playlist.entries.count() < 3:
        return Response({"error": "최소 3곡이 포함된 플레이리스트가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

    first_track = station.playlist.entries.order_by("order").first()
    station.status = RadioStation.Status.LIVE
    station.started_at = timezone.now()
    station.current_track = first_track.track if first_track else None
    station.current_track_index = 0
    station.current_track_position = 0
    station.save()

    return Response(RadioStationSerializer(station, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def end_broadcast(request, station_id):
    """POST /api/radio/stations/<id>/end/ - 방송 종료"""
    try:
        station = RadioStation.objects.get(id=station_id, dj=request.user)
    except RadioStation.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    station.status = RadioStation.Status.ENDED
    station.ended_at = timezone.now()
    station.save()

    # 모든 청취자 비활성화
    station.listeners.filter(is_active=True).update(is_active=False, left_at=timezone.now())

    # WebSocket으로 종료 알림
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"radio_{station_id}",
        {"type": "broadcast_ended", "station_id": str(station_id)},
    )

    return Response({"status": "ended"})


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def next_track(request, station_id):
    """POST /api/radio/stations/<id>/next/ - DJ가 다음 곡으로 이동"""
    try:
        station = RadioStation.objects.get(id=station_id, dj=request.user, status=RadioStation.Status.LIVE)
    except RadioStation.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    entries = list(station.playlist.entries.order_by("order").select_related("track"))
    next_index = station.current_track_index + 1

    if next_index >= len(entries):
        next_index = 0  # 반복 재생

    station.current_track = entries[next_index].track
    station.current_track_index = next_index
    station.current_track_position = 0
    station.save()

    # WebSocket으로 트랙 변경 알림
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"radio_{station_id}",
        {
            "type": "track_changed",
            "track": {
                "id": str(station.current_track.id),
                "title": station.current_track.title,
                "artist": station.current_track.artist_name,
                "creation_type": station.current_track.creation_type,
                "duration": station.current_track.duration_seconds,
            },
            "index": next_index,
        },
    )

    return Response(RadioStationSerializer(station, context={"request": request}).data)


# ═══════════════════════════════════════
#  LISTENERS
# ═══════════════════════════════════════

@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def join_station(request, station_id):
    """POST /api/radio/stations/<id>/join/ - 방송 참여"""
    try:
        station = RadioStation.objects.get(id=station_id, status=RadioStation.Status.LIVE)
    except RadioStation.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    if station.listener_count >= station.max_listeners:
        return Response({"error": "청취자가 가득 찼습니다."}, status=status.HTTP_403_FORBIDDEN)

    listener, created = RadioListener.objects.update_or_create(
        station=station, user=request.user,
        defaults={"is_active": True, "left_at": None},
    )

    # 입장 시스템 메시지
    RadioChatMessage.objects.create(
        station=station, user=request.user,
        content=f"{request.user.nickname}님이 입장했습니다.",
        is_system=True,
    )

    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"radio_{station_id}",
        {
            "type": "listener_joined",
            "user_id": str(request.user.id),
            "nickname": request.user.nickname,
            "listener_count": station.listener_count,
        },
    )

    return Response(RadioStationSerializer(station, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def leave_station(request, station_id):
    """POST /api/radio/stations/<id>/leave/ - 방송 퇴장"""
    RadioListener.objects.filter(
        station_id=station_id, user=request.user
    ).update(is_active=False, left_at=timezone.now())

    return Response({"status": "left"})


# ═══════════════════════════════════════
#  CHAT HISTORY
# ═══════════════════════════════════════

class ChatHistoryView(generics.ListAPIView):
    """GET /api/radio/stations/<id>/chat/ - 채팅 기록"""
    serializer_class = RadioChatMessageSerializer

    def get_queryset(self):
        return (
            RadioChatMessage.objects
            .filter(station_id=self.kwargs["station_id"])
            .select_related("user")
            .order_by("-created_at")[:200]
        )


# ═══════════════════════════════════════
#  SONG REQUESTS
# ═══════════════════════════════════════

class SongRequestListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/radio/stations/<id>/requests/"""
    serializer_class = SongRequestSerializer

    def get_queryset(self):
        return SongRequest.objects.filter(
            station_id=self.kwargs["station_id"], is_played=False
        ).select_related("track", "requester")

    def perform_create(self, serializer):
        serializer.save(
            station_id=self.kwargs["station_id"],
            requester=self.request.user,
        )


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def vote_song_request(request, station_id, request_id):
    """POST /api/radio/stations/<id>/requests/<request_id>/vote/"""
    try:
        song_req = SongRequest.objects.get(id=request_id, station_id=station_id)
    except SongRequest.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    song_req.votes += 1
    song_req.save(update_fields=["votes"])
    return Response({"votes": song_req.votes})
