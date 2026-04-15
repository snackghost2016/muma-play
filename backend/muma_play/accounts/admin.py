from django.contrib import admin
from django.contrib.auth import get_user_model

User = get_user_model()

@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["nickname", "email", "is_muma_creator", "is_muma_publisher", "is_online", "date_joined"]
    search_fields = ["nickname", "email"]
    list_filter = ["is_muma_creator", "is_muma_publisher", "is_online"]
