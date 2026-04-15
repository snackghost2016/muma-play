from django.urls import path
from . import views

app_name = "social"

urlpatterns = [
    # Feed
    path("feed/", views.FeedView.as_view(), name="feed"),

    # Posts
    path("posts/", views.PostCreateView.as_view(), name="post-create"),
    path("posts/<uuid:id>/", views.PostDetailView.as_view(), name="post-detail"),
    path("posts/<uuid:post_id>/like/", views.toggle_like, name="toggle-like"),
    path("posts/<uuid:post_id>/comments/", views.CommentListCreateView.as_view(), name="comments"),

    # Follow
    path("follow/<uuid:user_id>/", views.toggle_follow, name="toggle-follow"),
    path("users/<uuid:user_id>/followers/", views.FollowerListView.as_view(), name="followers"),
    path("users/<uuid:user_id>/following/", views.FollowingListView.as_view(), name="following"),

    # DM
    path("dm/", views.ConversationListView.as_view(), name="conversations"),
    path("dm/start/", views.start_conversation, name="start-conversation"),
    path("dm/<uuid:conversation_id>/messages/", views.MessageListView.as_view(), name="messages"),
    path("dm/<uuid:conversation_id>/send/", views.send_message, name="send-message"),

    # Notifications
    path("notifications/", views.NotificationListView.as_view(), name="notifications"),
    path("notifications/read/", views.mark_notifications_read, name="mark-read"),

    # Block
    path("block/<uuid:user_id>/", views.toggle_block, name="toggle-block"),
]
