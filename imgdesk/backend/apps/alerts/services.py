from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def push_user_notification(user_id, title: str, body: str = "", issue_identifier: str | None = None):
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"user_{user_id}",
        {
            "type": "send_notification",
            "title": title,
            "body": body,
            "issue_identifier": issue_identifier,
        },
    )


def broadcast_board_update(app_slug: str, identifier: str, status: str, action: str):
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"app_board_{app_slug}",
        {
            "type": "issue_updated",
            "identifier": identifier,
            "status": status,
            "action": action,
        },
    )