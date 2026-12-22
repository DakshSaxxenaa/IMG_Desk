import uuid
from django.conf import settings
from django.db import models


class App(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=50, unique=True)
    key_prefix = models.CharField(max_length=10, unique=True)  # e.g., "CHK"
    description = models.TextField(blank=True)
    issue_counter = models.PositiveIntegerField(default=0)
    escalation_timeout_minutes = models.PositiveIntegerField(default=15)

    class Meta:
        db_table = "apps"

    def __str__(self):
        return f"{self.name} ({self.key_prefix})"


class AppMembership(models.Model):
    class Role(models.TextChoices):
        APP_MAINTAINER = "app_maintainer", "App Maintainer"
        DEVELOPER = "developer", "Developer"
        VIEWER = "viewer", "Viewer"
        REPORTER = "reporter", "Reporter"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="app_memberships")
    app = models.ForeignKey(App, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.REPORTER)

    class Meta:
        db_table = "app_memberships"
        unique_together = ("user", "app")

    def __str__(self):
        return f"{self.user.email} → {self.app.slug} ({self.role})"


class Label(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    app = models.ForeignKey(App, on_delete=models.CASCADE, related_name="labels")
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=7, default="#6B7280")  # Hex code

    class Meta:
        db_table = "labels"
        unique_together = ("app", "name")

    def __str__(self):
        return f"{self.app.key_prefix}: {self.name}"