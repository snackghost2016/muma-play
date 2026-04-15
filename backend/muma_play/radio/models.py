from django.conf import settings
from django.db import models
from muma_play.core.models import TimeStampedModel


class RadioStation(TimeStampedModel):
    """라디오 방송 (플레이리스트 기반)"""

    class Status(models.TextChoices):
        LIVE = "live", "방송 중"
        ENDED = "ended", "종료"
        SCHEDULED = "scheduled", "예정"

    dj = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="radio_stations"
    )
    title = models.CharField(max_length=100)
    description = models.TextField(max_length=300, blank=True)
    cover_image = models.ImageField(upload_to="radio/%Y/%m/", blank=True)

    # 방송에 사용할 플레이리스트
    playlist = models.ForeignKey(
        "music.Playlist", on_delete=models.SET_NULL, null=True, related_name="radio_stations"
    )

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.SCHEDULED)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    # 현재 재생 상태
    current_track = models.ForeignKey(
        "music.Track", on_delete=models.SET_NULL, null=True, blank=True
    )
    current_track_position = models.PositiveIntegerField(default=0, help_text="현재 트랙 재생 위치 (초)")
    current_track_index = models.PositiveIntegerField(default=0, help_text="플레이리스트 내 순서")

    # 설정
    max_listeners = models.PositiveIntegerField(default=500)
    chat_enabled = models.BooleanField(default=True)
    allow_song_requests = models.BooleanField(default=False)

    class Meta:
        db_table = "radio_stations"
        ordering = ["-created_at"]

    def __str__(self):
        return f"📻 {self.title} by {self.dj.nickname}"

    @property
    def listener_count(self):
        return self.listeners.filter(is_active=True).count()


class RadioListener(TimeStampedModel):
    """라디오 청취자"""
    station = models.ForeignKey(RadioStation, on_delete=models.CASCADE, related_name="listeners")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="radio_listening"
    )
    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "radio_listeners"
        unique_together = ("station", "user")


class RadioChatMessage(TimeStampedModel):
    """라디오 채팅 메시지 (영속 저장)"""
    station = models.ForeignKey(RadioStation, on_delete=models.CASCADE, related_name="chat_messages")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="radio_chats"
    )
    content = models.TextField(max_length=300)
    is_system = models.BooleanField(default=False, help_text="시스템 메시지 (입장/퇴장 등)")

    class Meta:
        db_table = "radio_chat_messages"
        ordering = ["created_at"]


class SongRequest(TimeStampedModel):
    """곡 요청"""
    station = models.ForeignKey(RadioStation, on_delete=models.CASCADE, related_name="song_requests")
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="song_requests"
    )
    track = models.ForeignKey("music.Track", on_delete=models.CASCADE)
    votes = models.PositiveIntegerField(default=0)
    is_played = models.BooleanField(default=False)

    class Meta:
        db_table = "song_requests"
        ordering = ["-votes", "created_at"]
