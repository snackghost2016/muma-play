from django.conf import settings
from django.db import models
from muma_play.core.models import TimeStampedModel


class Track(TimeStampedModel):
    """음악 트랙 (무마 창작곡 + 외부 유명곡)"""

    class CreationType(models.TextChoices):
        MANUAL = "manual", "수동 작사·작곡"
        AI = "ai", "AI 작곡"
        FAMOUS = "famous", "기존 유명곡"

    class Source(models.TextChoices):
        MUMA = "muma", "무마 플랫폼"
        EXTERNAL = "external", "외부"

    title = models.CharField(max_length=200)
    artist_name = models.CharField(max_length=100)
    artist_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name="tracks",
    )

    # 창작 방식 구분 (무마 핵심 기능)
    creation_type = models.CharField(max_length=10, choices=CreationType.choices)
    source = models.CharField(max_length=10, choices=Source.choices, default=Source.MUMA)

    # 오디오
    audio_file = models.FileField(upload_to="tracks/%Y/%m/", blank=True)
    audio_url = models.URLField(blank=True, help_text="외부 스트리밍 URL (무마 CDN 등)")
    duration_seconds = models.PositiveIntegerField(default=0)

    # 메타데이터
    cover_image = models.ImageField(upload_to="covers/%Y/%m/", blank=True)
    genre = models.CharField(max_length=50, blank=True)
    tags = models.JSONField(default=list, blank=True)
    description = models.TextField(max_length=500, blank=True)

    # 무마 연동
    muma_track_id = models.CharField(max_length=100, blank=True, unique=True, null=True)

    # 통계
    play_count = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "tracks"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["creation_type"]),
            models.Index(fields=["genre"]),
            models.Index(fields=["-play_count"]),
        ]

    def __str__(self):
        return f"{self.title} - {self.artist_name} ({self.get_creation_type_display()})"

    @property
    def like_count(self):
        return self.likes.count()

    @property
    def duration_display(self):
        m, s = divmod(self.duration_seconds, 60)
        return f"{m}:{s:02d}"


class TrackLike(TimeStampedModel):
    """곡 좋아요"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="track_likes"
    )
    track = models.ForeignKey(Track, on_delete=models.CASCADE, related_name="likes")

    class Meta:
        db_table = "track_likes"
        unique_together = ("user", "track")


class Playlist(TimeStampedModel):
    """플레이리스트"""
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="playlists"
    )
    title = models.CharField(max_length=100)
    description = models.TextField(max_length=300, blank=True)
    cover_image = models.ImageField(upload_to="playlists/%Y/%m/", blank=True)
    is_public = models.BooleanField(default=True)

    class Meta:
        db_table = "playlists"
        ordering = ["-updated_at"]

    @property
    def track_count(self):
        return self.entries.count()

    @property
    def total_duration(self):
        total = sum(e.track.duration_seconds for e in self.entries.select_related("track"))
        m, s = divmod(total, 60)
        h, m = divmod(m, 60)
        if h:
            return f"{h}시간 {m}분"
        return f"{m}분"


class PlaylistEntry(TimeStampedModel):
    """플레이리스트 내 트랙"""
    playlist = models.ForeignKey(Playlist, on_delete=models.CASCADE, related_name="entries")
    track = models.ForeignKey(Track, on_delete=models.CASCADE, related_name="playlist_entries")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "playlist_entries"
        ordering = ["order"]
        unique_together = ("playlist", "track")


class PlayHistory(TimeStampedModel):
    """재생 기록"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="play_history"
    )
    track = models.ForeignKey(Track, on_delete=models.CASCADE, related_name="plays")
    played_at = models.DateTimeField(auto_now_add=True)
    duration_listened = models.PositiveIntegerField(default=0, help_text="실제 청취 시간 (초)")

    class Meta:
        db_table = "play_history"
        ordering = ["-played_at"]
