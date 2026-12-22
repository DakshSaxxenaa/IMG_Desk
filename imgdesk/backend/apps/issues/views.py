from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.issues.models import Issue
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