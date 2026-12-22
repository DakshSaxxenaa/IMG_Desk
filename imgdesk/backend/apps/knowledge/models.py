import uuid
from django.conf import settings
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField
from django.db import models
from apps.issues.models import Issue
from apps.workspace.models import App


class Workbook(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    issue = models.OneToOneField(Issue, on_delete=models.CASCADE, related_name="workbook")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.DRAFT)

    summary = models.TextField(blank=True)
    symptoms = models.TextField(blank=True)
    root_cause = models.TextField(blank=True)
    affected_components = models.TextField(blank=True)
    steps_taken = models.TextField(blank=True)
    fix = models.TextField(blank=True)
    verification = models.TextField(blank=True)
    prevention = models.TextField(blank=True)
    links = models.JSONField(default=list, blank=True)

    search_vector = SearchVectorField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "workbooks"
        indexes = [GinIndex(fields=["search_vector"])]

    def __str__(self):
        return f"Workbook: {self.issue.identifier}"


class RunbookEntry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    app = models.ForeignKey(App, on_delete=models.CASCADE, related_name="runbook_entries")
    source_workbook = models.ForeignKey(Workbook, on_delete=models.SET_NULL, null=True, blank=True, related_name="promoted_runbooks")
    title = models.CharField(max_length=255)
    topic = models.CharField(max_length=100, db_index=True)
    body = models.TextField()
    search_vector = SearchVectorField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "runbook_entries"
        indexes = [GinIndex(fields=["search_vector"])]


class DocRepository(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    app = models.ForeignKey(App, on_delete=models.CASCADE, related_name="doc_repositories")
    repo_url = models.URLField()
    branch = models.CharField(max_length=100, default="main")
    last_synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "doc_repositories"


class DocPage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    repository = models.ForeignKey(DocRepository, on_delete=models.CASCADE, related_name="pages")
    path = models.CharField(max_length=500)
    title = models.CharField(max_length=255)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "doc_pages"
        unique_together = ("repository", "path")


class DocSection(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    page = models.ForeignKey(DocPage, on_delete=models.CASCADE, related_name="sections")
    heading = models.CharField(max_length=255)
    content = models.TextField()
    order = models.PositiveIntegerField(default=0)
    search_vector = SearchVectorField(null=True, blank=True)

    class Meta:
        db_table = "doc_sections"
        ordering = ["order"]
        indexes = [GinIndex(fields=["search_vector"])]