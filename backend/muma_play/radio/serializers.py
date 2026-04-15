from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import RadioStation, RadioListener, RadioChatMessage, SongRequest

User = get_user_model()


class RadioStationSerializer(serializers.ModelSerializer):
    dj_nickname = serializers.CharField(source="dj.nickname", read_only=True)
    dj_avatar = serializers.ImageField(source="dj.avatar", read_only=True)
    listener_count = serializers.IntegerField(read_only=True)
    current_track_title = serializers.CharField(source="current_track.title", read_only=True, default=None)
    current_track_artist = serializers.CharField(source="current_track.artist_name", read_only=True, default=None)

    class Meta:
        model = RadioStation
        fields = [
            "id", "dj", "dj_nickname", "dj_avatar",
            "title", "description", "cover_image",
            "playlist", "status", "started_at", "ended_at",
            "current_track", "current_track_title", "current_track_artist",
            "current_track_position", "current_track_index",
            "listener_count", "chat_enabled", "allow_song_requests",
            "created_at",
        ]
        read_only_fields = [
            "id", "dj", "status", "started_at", "ended_at",
            "current_track", "current_track_position", "current_track_index",
        ]


class RadioStationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RadioStation
        fields = ["title", "description", "cover_image", "playlist", "chat_enabled", "allow_song_requests"]


class RadioChatMessageSerializer(serializers.ModelSerializer):
    nickname = serializers.CharField(source="user.nickname", read_only=True)

    class Meta:
        model = RadioChatMessage
        fields = ["id", "user", "nickname", "content", "is_system", "created_at"]
        read_only_fields = ["id", "user", "is_system"]


class SongRequestSerializer(serializers.ModelSerializer):
    track_title = serializers.CharField(source="track.title", read_only=True)
    requester_nickname = serializers.CharField(source="requester.nickname", read_only=True)

    class Meta:
        model = SongRequest
        fields = ["id", "track", "track_title", "requester", "requester_nickname", "votes", "is_played", "created_at"]
        read_only_fields = ["id", "requester", "votes", "is_played"]
