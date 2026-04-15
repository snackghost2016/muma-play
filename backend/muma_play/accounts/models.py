from django.contrib.auth.models import AbstractUser
from django.db import models
from muma_play.core.models import TimeStampedModel
import uuid


class User(AbstractUser):
    """Custom user with profile fields for MUMA Play."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nickname = models.CharField(max_length=30, unique=True)
    bio = models.TextField(max_length=200, blank=True)
    avatar = models.ImageField(upload_to="avatars/%Y/%m/", blank=True)
    preferred_genres = models.JSONField(default=list, blank=True)
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(null=True, blank=True)

    # MUMA integration
    muma_user_id = models.CharField(max_length=100, blank=True, help_text="연동된 무마 계정 ID")
    is_muma_creator = models.BooleanField(default=False)
    is_muma_publisher = models.BooleanField(default=False)

    class Meta:
        db_table = "users"

    def __str__(self):
        return f"@{self.nickname}"

    @property
    def follower_count(self):
        return self.followers.count()

    @property
    def following_count(self):
        return self.following.count()
