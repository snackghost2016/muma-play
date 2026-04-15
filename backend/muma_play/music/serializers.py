from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Track, TrackLike, Playlist, PlaylistEntry, PlayHistory

User = get_user_model()


class TrackSerializer(serializers.ModelSerializer):
    like_count = serializers.IntegerField(read_only=True)
    duration_display = serializers.CharField(read_only=True)
    creation_type_display = serializers.CharField(source="get_creation_type_display", read_only=True)
    is_liked_by_me = serializers.SerializerMethodField()

    class Meta:
        model = Track
        fields = [
            "id", "title", "artist_name", "artist_user",
            "creation_type", "creation_type_display", "source",
            "audio_url", "duration_seconds", "duration_display",
            "cover_image", "genre", "tags", "description",
            "play_count", "like_count", "is_liked_by_me", "created_at",
        ]

    def get_is_liked_by_me(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()


class PlaylistEntrySerializer(serializers.ModelSerializer):
    track = TrackSerializer(read_only=True)

    class Meta:
        model = PlaylistEntry
        fields = ["id", "track", "order"]


class PlaylistSerializer(serializers.ModelSerializer):
    track_count = serializers.IntegerField(read_only=True)
    total_duration = serializers.CharField(read_only=True)
    owner_nickname = serializers.CharField(source="owner.nickname", read_only=True)

    class Meta:
        model = Playlist
        fields = [
            "id", "owner", "owner_nickname", "title", "description",
            "cover_image", "is_public", "track_count", "total_duration",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner"]


class PlaylistDetailSerializer(PlaylistSerializer):
    entries = PlaylistEntrySerializer(many=True, read_only=True)

    class Meta(PlaylistSerializer.Meta):
        fields = PlaylistSerializer.Meta.fields + ["entries"]


class PlayHistorySerializer(serializers.ModelSerializer):
    track = TrackSerializer(read_only=True)

    class Meta:
        model = PlayHistory
        fields = ["id", "track", "played_at", "duration_listened"]
