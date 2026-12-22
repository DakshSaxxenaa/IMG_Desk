from rest_framework.permissions import BasePermission
from apps.workspace.models import AppMembership


def get_app_role(user, app):
    """Returns the user's role name for a given App, or None if not a member."""
    if not user or not user.is_authenticated:
        return None
    if user.is_admin or user.is_superuser:
        return "admin"
    membership = AppMembership.objects.filter(user=user, app=app).first()
    return membership.role if membership else None


class IsAppMemberOrIssueReporter(BasePermission):
    """
    Read access: Admins, any App member (Maintainer/Dev/Viewer),
    or the Reporter who created the specific issue.
    """
    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.is_admin or user.is_superuser:
            return True

        app = getattr(obj, "app", obj)
        role = get_app_role(user, app)

        if role in ("app_maintainer", "developer", "viewer"):
            return True
        if role == "reporter" and hasattr(obj, "reporter_id"):
            return obj.reporter_id == user.id
        return False


class CanModifyAppIssues(BasePermission):
    """Write access on issues: Admin, App Maintainer, or Developer."""
    def has_object_permission(self, request, view, obj):
        app = getattr(obj, "app", obj)
        role = get_app_role(request.user, app)
        return role in ("admin", "app_maintainer", "developer")


class IsAppMaintainerOrAdmin(BasePermission):
    """Triage, Runbook promotion, and App config: Admin or App Maintainer only."""
    def has_object_permission(self, request, view, obj):
        app = getattr(obj, "app", obj)
        role = get_app_role(request.user, app)
        return role in ("admin", "app_maintainer")


class MCPTokenScopeAndRoleCheck(BasePermission):
    """
    Checks that an MCP Personal Access Token has the required scope
    ("read" vs "write") before delegating to object-level RBAC.
    """
    required_scope = "read"

    def has_permission(self, request, view):
        token = getattr(request, "mcp_token", None)
        if not token:
            return request.user.is_authenticated
        return self.required_scope in (token.scopes or [])