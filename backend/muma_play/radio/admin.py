from django.contrib import admin
from .models import RadioStation, RadioListener, RadioChatMessage, SongRequest

@admin.register(RadioStation)
class RadioStationAdmin(admin.ModelAdmin):
    list_display = ["title", "dj", "status", "listener_count", "started_at"]
    list_filter = ["status"]
    search_fields = ["title", "dj__nickname"]

admin.site.register(RadioListener)
admin.site.register(RadioChatMessage)
admin.site.register(SongRequest)
