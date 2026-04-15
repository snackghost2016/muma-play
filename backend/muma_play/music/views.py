from rest_framework import generics, permissions, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.db.models import F
from django_filters.rest_framework import DjangoFilterBackend

from .models import Track, TrackLike, Playlist, PlaylistEntry, PlayHistory
from .serializers import (
    TrackSerializer, PlaylistSerializer, PlaylistDetailSerializer,
    PlaylistEntrySerializer, PlayHistorySerializer,
)


# ═══════════════════════════════════════
#  TRACKS
# ═══════════════════════════════════════

class TrackListView(generics.ListAPIView):
    """GET /api/music/tracks/ - 곡 목록 (검색/필터)"""
    serializer_class = TrackSerializer
    queryset = Track.objects.all()
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["creation_type", "source", "genre"]
    search_fields = ["title", "artist_name", "tags"]
    ordering_fields = ["created_at", "play_count"]


class TrackDetailView(generics.RetrieveAPIView):
    """GET /api/music/tracks/<id>/"""
    serializer_class = TrackSerializer
    queryset = Track.objects.all()
    lookup_field = "id"


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def toggle_track_like(request, track_id):
    """POST /api/music/tracks/<id>/like/"""
    try:
        track = Track.objects.get(id=track_id)
    except Track.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    like, created = TrackLike.objects.get_or_create(user=request.user, track=track)
    if not created:
        like.delete()
        return Response({"liked": False, "count": track.like_count})
    return Response({"liked": True, "count": track.like_count}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def record_play(request, track_id):
    """POST /api/music/tracks/<id>/play/ - 재생 기록"""
    try:
        track = Track.objects.get(id=track_id)
    except Track.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    Track.objects.filter(id=track_id).update(play_count=F("play_count") + 1)
    PlayHistory.objects.create(
        user=request.user, track=track,
        duration_listened=request.data.get("duration", 0),
    )
    return Response({"play_count": track.play_count + 1})


class PopularTracksView(generics.ListAPIView):
    """GET /api/music/tracks/popular/ - 인기곡"""
    serializer_class = TrackSerializer

    def get_queryset(self):
        return Track.objects.order_by("-play_count")[:50]


class LikedTracksView(generics.ListAPIView):
    """GET /api/music/tracks/liked/ - 좋아요한 곡"""
    serializer_class = TrackSerializer

    def get_queryset(self):
        liked_ids = self.request.user.track_likes.values_list("track_id", flat=True)
        return Track.objects.filter(id__in=liked_ids)


# ═══════════════════════════════════════
#  PLAYLISTS
# ═══════════════════════════════════════

class PlaylistListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/music/playlists/"""
    serializer_class = PlaylistSerializer

    def get_queryset(self):
        user_id = self.request.query_params.get("user_id")
        if user_id:
            return Playlist.objects.filter(owner_id=user_id, is_public=True)
        return self.request.user.playlists.all()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class PlaylistDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/music/playlists/<id>/"""
    serializer_class = PlaylistDetailSerializer
    queryset = Playlist.objects.prefetch_related("entries__track")
    lookup_field = "id"


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def add_to_playlist(request, playlist_id):
    """POST /api/music/playlists/<id>/add/ - 플레이리스트에 곡 추가"""
    try:
        playlist = Playlist.objects.get(id=playlist_id, owner=request.user)
    except Playlist.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

    track_id = request.data.get("track_id")
    if not track_id:
        return Response({"error": "track_id가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

    max_order = playlist.entries.count()
    entry, created = PlaylistEntry.objects.get_or_create(
        playlist=playlist, track_id=track_id,
        defaults={"order": max_order},
    )
    if not created:
        return Response({"error": "이미 추가된 곡입니다."}, status=status.HTTP_409_CONFLICT)
    return Response(PlaylistEntrySerializer(entry).data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([permissions.IsAuthenticated])
def remove_from_playlist(request, playlist_id, entry_id):
    """DELETE /api/music/playlists/<id>/entries/<entry_id>/"""
    try:
        entry = PlaylistEntry.objects.get(
            id=entry_id, playlist_id=playlist_id, playlist__owner=request.user
        )
    except PlaylistEntry.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    entry.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ═══════════════════════════════════════
#  PLAY HISTORY
# ═══════════════════════════════════════

class PlayHistoryView(generics.ListAPIView):
    """GET /api/music/history/"""
    serializer_class = PlayHistorySerializer

    def get_queryset(self):
        return PlayHistory.objects.filter(user=self.request.user).select_related("track")[:100]
