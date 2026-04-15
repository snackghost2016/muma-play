from django.urls import path
from . import views

app_name = "accounts"

urlpatterns = [
    path("register/", views.RegisterView.as_view(), name="register"),
    path("me/", views.MyProfileView.as_view(), name="my-profile"),
    path("users/<uuid:id>/", views.UserProfileView.as_view(), name="user-profile"),
    path("search/", views.UserSearchView.as_view(), name="user-search"),
]
