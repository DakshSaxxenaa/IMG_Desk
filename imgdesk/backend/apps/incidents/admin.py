from django.contrib import admin
from .models import Incident, IncidentUpdate


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ("issue", "severity", "status", "acknowledged_by", "escalated_at", "resolved_at")
    list_filter = ("severity", "status")


admin.site.register(IncidentUpdate)