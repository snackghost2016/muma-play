from django.contrib import admin
from .models import Follow, Post, PostLike, Comment, Conversation, DirectMessage, Notification, Block

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ["author", "content", "like_count", "comment_count", "created_at"]
    search_fields = ["content", "author__nickname"]

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ["id", "last_message_at"]

admin.site.register(Follow)
admin.site.register(PostLike)
admin.site.register(Comment)
admin.site.register(DirectMessage)
admin.site.register(Notification)
admin.site.register(Block)
