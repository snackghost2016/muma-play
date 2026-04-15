from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r"ws/radio/(?P<station_id>[0-9a-f-]+)/$", consumers.RadioConsumer.as_asgi()),
]
