from rest_framework import serializers
from .models import Incident, IncidentUpdate


class IncidentUpdateSerializer(serializers.ModelSerializer):
    author_email = serializers.ReadOnlyField(source="author.email")

    class Meta:
        model = IncidentUpdate
        fields = ["id", "status", "message", "author_email", "created_at"]
        read_only_fields = ["id", "author_email", "created_at"]


class IncidentSerializer(serializers.ModelSerializer):
    issue_identifier = serializers.ReadOnlyField(source="issue.identifier")
    issue_title = serializers.ReadOnlyField(source="issue.title")
    acknowledged_by_email = serializers.ReadOnlyField(source="acknowledged_by.email")
    updates = IncidentUpdateSerializer(many=True, read_only=True)

    class Meta:
        model = Incident
        fields = [
            "id",
            "issue",
            "issue_identifier",
            "issue_title",
            "severity",
            "status",
            "acknowledged_at",
            "acknowledged_by_email",
            "escalated_at",
            "resolved_at",
            "created_at",
            "updates",
        ]
        read_only_fields = [
            "id",
            "acknowledged_at",
            "acknowledged_by_email",
            "escalated_at",
            "resolved_at",
            "created_at",
        ]