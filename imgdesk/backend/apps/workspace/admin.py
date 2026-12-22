from django.contrib import admin
from .models import App, AppMembership, Label


@admin.register(App)
class AppAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "key_prefix", "issue_counter", "escalation_timeout_minutes")
    search_fields = ("name", "slug", "key_prefix")


@admin.register(AppMembership)
class AppMembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "app", "role")
    list_filter = ("app", "role")


admin.site.register(Label)