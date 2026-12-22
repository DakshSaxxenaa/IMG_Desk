from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r"ws/notifications/$", consumers.NotificationConsumer.as_asgi()),
    re_path(r"ws/apps/(?P<app_slug>[\w-]+)/board/$", consumers.AppBoardConsumer.as_asgi()),
]