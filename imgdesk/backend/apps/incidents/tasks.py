from celery import shared_task
from django.utils import timezone
from apps.accounts.models import User
from apps.alerts.models import Notification
from apps.incidents.models import Incident


@shared_task
def check_and_escalate_incident(incident_id: str):
    """
    Scheduled when a SEV1/SEV2 incident is created.
    If still unacknowledged after app.escalation_timeout_minutes, escalate to Admins.
    """
    try:
        incident = Incident.objects.select_related("issue", "issue__app").get(id=incident_id)
    except Incident.DoesNotExist:
        return "Incident not found"

    # Already handled or resolved — do nothing
    if incident.acknowledged_at is not None or incident.status == Incident.Status.RESOLVED:
        return f"Incident {incident.issue.identifier} already handled."

    if incident.escalated_at is not None:
        return f"Incident {incident.issue.identifier} already escalated."

    incident.escalated_at = timezone.now()
    incident.save(update_fields=["escalated_at"])

    admins = User.objects.filter(is_admin=True, is_active=True)
    notifications = [
        Notification(
            recipient=admin,
            issue=incident.issue,
            title=f"ESCALATED [{incident.severity}]: {incident.issue.identifier}",
            body=(
                f"Incident on {incident.issue.app.name} was not acknowledged within "
                f"{incident.issue.app.escalation_timeout_minutes} minutes."
            ),
        )
        for admin in admins
    ]
    Notification.objects.bulk_create(notifications)
    return f"Escalated {incident.issue.identifier} to {len(notifications)} admin(s)."