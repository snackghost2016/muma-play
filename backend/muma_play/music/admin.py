from django.contrib import admin
from .models import Track, TrackLike, Playlist, PlaylistEntry, PlayHistory

@admin.register(Track)
class TrackAdmin(admin.ModelAdmin):
    list_display = ["title", "artist_name", "creation_type", "source", "play_count", "created_at"]
    list_filter = ["creation_type", "source", "genre"]
    search_fields = ["title", "artist_name"]

@admin.register(Playlist)
class PlaylistAdmin(admin.ModelAdmin):
    list_display = ["title", "owner", "is_public", "track_count", "created_at"]

admin.site.register(TrackLike)
admin.site.register(PlaylistEntry)
admin.site.register(PlayHistory)
