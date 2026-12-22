from django.contrib import admin
from .models import Issue, IssueLabel, IssueRelation, Comment, Attachment, IssueActivity


@admin.register(Issue)
class IssueAdmin(admin.ModelAdmin):
    list_display = ("identifier", "title", "app", "issue_type", "status", "priority", "reporter", "assignee")
    list_filter = ("app", "status", "priority", "issue_type")
    search_fields = ("identifier", "title", "description")


admin.site.register(IssueLabel)
admin.site.register(IssueRelation)
admin.site.register(Comment)
admin.site.register(Attachment)
admin.site.register(IssueActivity)