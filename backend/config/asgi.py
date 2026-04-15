"""
ASGI config - HTTP + WebSocket routing
"""
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application

from muma_play.social.routing import websocket_urlpatterns as social_ws
from muma_play.radio.routing import websocket_urlpatterns as radio_ws

application = ProtocolTypeRouter(
    {
        "http": get_asgi_application(),
        "websocket": AllowedHostsOriginValidator(
            AuthMiddlewareStack(URLRouter(social_ws + radio_ws))
        ),
    }
)
