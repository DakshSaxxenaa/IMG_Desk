from django.utils import timezone
from apps.incidents.models import Incident, IncidentUpdate
from apps.incidents.tasks import check_and_escalate_incident
from apps.issues.models import Issue


def declare_incident(*, issue: Issue, severity: str = Incident.Severity.SEV2, actor=None) -> Incident:
    """Creates an Incident for an Issue and schedules its Celery SLA escalation timer."""
    incident = Incident.objects.create(
        issue=issue,
        severity=severity,
        status=Incident.Status.INVESTIGATING,
    )

    timeout_seconds = issue.app.escalation_timeout_minutes * 60
    task = check_and_escalate_incident.apply_async(
        args=[str(incident.id)],
        countdown=timeout_seconds,
    )
    incident.escalation_task_id = task.id
    incident.save(update_fields=["escalation_task_id"])

    IncidentUpdate.objects.create(
        incident=incident,
        author=actor,
        status=Incident.Status.INVESTIGATING,
        message=f"Incident declared with severity {severity}. Escalation SLA: {issue.app.escalation_timeout_minutes}m.",
    )
    return incident


def acknowledge_incident(*, incident: Incident, actor) -> Incident:
    """Marks the incident acknowledged so the scheduled SLA task won't escalate it."""
    if not incident.acknowledged_at:
        incident.acknowledged_at = timezone.now()
        incident.acknowledged_by = actor
        incident.save(update_fields=["acknowledged_at", "acknowledged_by"])

        IncidentUpdate.objects.create(
            incident=incident,
            author=actor,
            status=incident.status,
            message=f"Incident acknowledged by {actor.full_name or actor.email}.",
        )
    return incident