from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth import get_user_model

from .serializers import (
    UserRegistrationSerializer,
    UserProfileSerializer,
    UserProfileUpdateSerializer,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """POST /api/accounts/register/ - 회원가입"""
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]


class MyProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/accounts/me/ - 내 프로필 조회/수정"""
    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return UserProfileUpdateSerializer
        return UserProfileSerializer

    def get_object(self):
        return self.request.user


class UserProfileView(generics.RetrieveAPIView):
    """GET /api/accounts/users/<id>/ - 사용자 프로필 조회"""
    serializer_class = UserProfileSerializer
    queryset = User.objects.all()
    lookup_field = "id"


class UserSearchView(generics.ListAPIView):
    """GET /api/accounts/search/?q=keyword - 사용자 검색"""
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        q = self.request.query_params.get("q", "")
        if len(q) < 2:
            return User.objects.none()
        return User.objects.filter(nickname__icontains=q)[:20]
