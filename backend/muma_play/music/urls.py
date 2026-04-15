from django.urls import path
from . import views

app_name = "music"

urlpatterns = [
    # Tracks
    path("tracks/", views.TrackListView.as_view(), name="track-list"),
    path("tracks/popular/", views.PopularTracksView.as_view(), name="popular-tracks"),
    path("tracks/liked/", views.LikedTracksView.as_view(), name="liked-tracks"),
    path("tracks/<uuid:id>/", views.TrackDetailView.as_view(), name="track-detail"),
    path("tracks/<uuid:track_id>/like/", views.toggle_track_like, name="toggle-track-like"),
    path("tracks/<uuid:track_id>/play/", views.record_play, name="record-play"),

    # Playlists
    path("playlists/", views.PlaylistListCreateView.as_view(), name="playlist-list"),
    path("playlists/<uuid:id>/", views.PlaylistDetailView.as_view(), name="playlist-detail"),
    path("playlists/<uuid:playlist_id>/add/", views.add_to_playlist, name="playlist-add"),
    path("playlists/<uuid:playlist_id>/entries/<uuid:entry_id>/", views.remove_from_playlist, name="playlist-remove"),

    # History
    path("history/", views.PlayHistoryView.as_view(), name="play-history"),
]
