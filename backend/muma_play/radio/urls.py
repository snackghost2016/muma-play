from django.urls import path
from . import views

app_name = "radio"

urlpatterns = [
    # Stations
    path("live/", views.LiveStationsView.as_view(), name="live-stations"),
    path("stations/", views.CreateStationView.as_view(), name="create-station"),
    path("stations/<uuid:id>/", views.StationDetailView.as_view(), name="station-detail"),
    path("stations/<uuid:station_id>/start/", views.start_broadcast, name="start-broadcast"),
    path("stations/<uuid:station_id>/end/", views.end_broadcast, name="end-broadcast"),
    path("stations/<uuid:station_id>/next/", views.next_track, name="next-track"),

    # Listeners
    path("stations/<uuid:station_id>/join/", views.join_station, name="join-station"),
    path("stations/<uuid:station_id>/leave/", views.leave_station, name="leave-station"),

    # Chat
    path("stations/<uuid:station_id>/chat/", views.ChatHistoryView.as_view(), name="chat-history"),

    # Song Requests
    path("stations/<uuid:station_id>/requests/", views.SongRequestListCreateView.as_view(), name="song-requests"),
    path("stations/<uuid:station_id>/requests/<uuid:request_id>/vote/", views.vote_song_request, name="vote-request"),
]
