from rest_framework import serializers
from apps.issues.models import Issue, Comment, IssueActivity
from apps.workspace.models import App


class IssueActivitySerializer(serializers.ModelSerializer):
    actor_email = serializers.ReadOnlyField(source="actor.email")

    class Meta:
        model = IssueActivity
        fields = ["id", "actor_email", "action", "metadata", "created_at"]


class CommentSerializer(serializers.ModelSerializer):
    author_email = serializers.ReadOnlyField(source="author.email")

    class Meta:
        model = Comment
        fields = ["id", "issue", "author_email", "body", "visibility", "created_at", "updated_at"]
        read_only_fields = ["id", "issue", "author_email", "created_at", "updated_at"]


class IssueSerializer(serializers.ModelSerializer):
    app_slug = serializers.SlugRelatedField(
        slug_field="slug", queryset=App.objects.all(), source="app", write_only=True
    )
    app_key = serializers.ReadOnlyField(source="app.key_prefix")
    reporter_email = serializers.ReadOnlyField(source="reporter.email")
    assignee_email = serializers.ReadOnlyField(source="assignee.email")
    activities = IssueActivitySerializer(many=True, read_only=True)

    class Meta:
        model = Issue
        fields = [
            "id",
            "identifier",
            "app_slug",
            "app_key",
            "title",
            "description",
            "issue_type",
            "status",
            "priority",
            "affected_url",
            "reporter_email",
            "assignee",
            "assignee_email",
            "due_date",
            "created_at",
            "updated_at",
            "activities",
        ]
        read_only_fields = ["id", "identifier", "status", "reporter_email", "created_at", "updated_at"]


class TriageActionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["accept", "decline", "duplicate"])
    target_status = serializers.ChoiceField(
        choices=Issue.Status.choices, default=Issue.Status.TODO, required=False
    )
    priority = serializers.ChoiceField(choices=Issue.Priority.choices, required=False)
    duplicate_of = serializers.SlugRelatedField(
        slug_field="identifier", queryset=Issue.objects.all(), required=False, allow_null=True
    )