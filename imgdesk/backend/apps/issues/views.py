from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.issues.models import Issue, Comment, IssueActivity
from apps.issues.serializers import IssueSerializer, TriageActionSerializer
from apps.issues.services import create_issue, triage_issue
from apps.workspace.permissions import (
    IsAppMemberOrIssueReporter,
    CanModifyAppIssues,
    IsAppMaintainerOrAdmin,
)


class IssueViewSet(viewsets.ModelViewSet):
    serializer_class = IssueSerializer
    lookup_field = "identifier"  # URLs look like /api/issues/CHK-1/

    def get_queryset(self):
        user = self.request.user
        qs = Issue.objects.select_related("app", "reporter", "assignee").prefetch_related("activities")
        if user.is_admin or user.is_superuser:
            return qs
        return qs.filter(app__memberships__user=user).distinct()

    def get_permissions(self):
        if self.action == "triage":
            return [IsAuthenticated(), IsAppMaintainerOrAdmin()]
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAuthenticated(), CanModifyAppIssues()]
        return [IsAuthenticated(), IsAppMemberOrIssueReporter()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        issue = create_issue(
            app=data["app"],
            reporter=request.user,
            title=data["title"],
            description=data.get("description", ""),
            issue_type=data.get("issue_type", Issue.IssueType.BUG),
            affected_url=data.get("affected_url"),
            priority=data.get("priority", Issue.Priority.NONE),
            assignee=data.get("assignee"),
        )
        return Response(self.get_serializer(issue).data, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        old_issue = self.get_object()
        old_status = old_issue.status
        old_priority = old_issue.priority

        issue = serializer.save()

        if issue.status != old_status:
            IssueActivity.objects.create(
                issue=issue,
                actor=self.request.user,
                action="status_changed",
                metadata={"from": old_status, "to": issue.status},
            )
        if issue.priority != old_priority:
            IssueActivity.objects.create(
                issue=issue,
                actor=self.request.user,
                action="priority_changed",
                metadata={"from": old_priority, "to": issue.priority},
            )

    @action(detail=True, methods=["post"])
    def triage(self, request, identifier=None):
        issue = self.get_object()
        serializer = TriageActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            updated_issue = triage_issue(
                issue=issue,
                actor=request.user,
                action=serializer.validated_data["action"],
                target_status=serializer.validated_data.get("target_status", Issue.Status.TODO),
                priority=serializer.validated_data.get("priority"),
                duplicate_of=serializer.validated_data.get("duplicate_of"),
            )
        except DjangoValidationError as exc:
            return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)

        return Response(self.get_serializer(updated_issue).data)

    @action(detail=True, methods=["get", "post"])
    def comments(self, request, identifier=None):
        issue = self.get_object()

        if request.method == "GET":
            qs = issue.comments.select_related("author").all()
            data = [
                {
                    "id": str(c.id),
                    "author_email": c.author.email if c.author else "unknown",
                    "author_name": (
                        getattr(c.author, "full_name", "") or c.author.email.split("@")[0]
                        if c.author
                        else "Unknown"
                    ),
                    "body": c.body,
                    "visibility": c.visibility,
                    "created_at": c.created_at.isoformat(),
                }
                for c in qs
            ]
            return Response(data)

        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail": "Comment body is required."}, status=status.HTTP_400_BAD_REQUEST)

        visibility = request.data.get("visibility", Comment.Visibility.PUBLIC)
        if visibility not in (Comment.Visibility.PUBLIC, Comment.Visibility.INTERNAL):
            visibility = Comment.Visibility.PUBLIC

        comment = Comment.objects.create(
            issue=issue,
            author=request.user,
            body=body,
            visibility=visibility,
        )
        IssueActivity.objects.create(
            issue=issue,
            actor=request.user,
            action="commented",
            metadata={"visibility": visibility},
        )
        return Response(
            {
                "id": str(comment.id),
                "author_email": request.user.email,
                "author_name": getattr(request.user, "full_name", "") or request.user.email.split("@")[0],
                "body": comment.body,
                "visibility": comment.visibility,
                "created_at": comment.created_at.isoformat(),
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["get"])
    def activity(self, request, identifier=None):
        issue = self.get_object()
        qs = issue.activities.select_related("actor").all()
        data = [
            {
                "id": str(a.id),
                "actor_email": a.actor.email if a.actor else "system",
                "action": a.action,
                "metadata": a.metadata,
                "created_at": a.created_at.isoformat(),
            }
            for a in qs
        ]
        return Response(data)