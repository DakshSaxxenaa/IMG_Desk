from django.db import transaction
from django.core.exceptions import ValidationError
from apps.workspace.models import App
from apps.issues.models import Issue, IssueActivity


def create_issue(
    *,
    app: App,
    reporter,
    title: str,
    description: str = "",
    issue_type: str = Issue.IssueType.BUG,
    affected_url: str | None = None,
    priority: str = Issue.Priority.NONE,
    assignee=None,
) -> Issue:
    """
    Creates an issue with an atomically incremented identifier (e.g., CHK-142)
    and logs the initial 'created' activity record.
    """
    with transaction.atomic():
        locked_app = App.objects.select_for_update().get(pk=app.pk)
        locked_app.issue_counter += 1
        locked_app.save(update_fields=["issue_counter"])

        identifier = f"{locked_app.key_prefix}-{locked_app.issue_counter}"

        issue = Issue.objects.create(
            app=locked_app,
            identifier=identifier,
            title=title,
            description=description,
            issue_type=issue_type,
            status=Issue.Status.TRIAGE,
            priority=priority,
            affected_url=affected_url,
            reporter=reporter,
            assignee=assignee,
        )

        IssueActivity.objects.create(
            issue=issue,
            actor=reporter,
            action="created",
            metadata={"issue_type": issue_type, "identifier": identifier},
        )

    return issue


def triage_issue(
    *,
    issue: Issue,
    actor,
    action: str,  # "accept" | "decline" | "duplicate"
    target_status: str = Issue.Status.TODO,
    priority: str | None = None,
    assignee=None,
    duplicate_of: Issue | None = None,
) -> Issue:
    """Processes an issue in the Triage Inbox."""
    with transaction.atomic():
        if action == "accept":
            issue.status = target_status
            if priority:
                issue.priority = priority
            if assignee:
                issue.assignee = assignee
        elif action == "decline":
            issue.status = Issue.Status.CANCELLED
        elif action == "duplicate":
            if not duplicate_of:
                raise ValidationError("duplicate_of is required when merging as duplicate.")
            issue.duplicate_of = duplicate_of
            issue.status = Issue.Status.CANCELLED
        else:
            raise ValidationError(f"Unknown triage action: {action}")

        issue.save()

        IssueActivity.objects.create(
            issue=issue,
            actor=actor,
            action=f"triage_{action}",
            metadata={
                "new_status": issue.status,
                "duplicate_of": duplicate_of.identifier if duplicate_of else None,
            },
        )

    return issue