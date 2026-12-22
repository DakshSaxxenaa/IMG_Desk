from django.core.exceptions import ValidationError
from apps.issues.models import Issue
from apps.issues.services import create_issue, triage_issue
from apps.workspace.models import App
from apps.workspace.permissions import get_app_role

MCP_TOOLS = [
    {
        "name": "list_issues",
        "description": "List issues in an IMG Desk app that the authenticated user can access.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "app_slug": {"type": "string", "description": "App slug (e.g., chakra)"},
                "status": {"type": "string", "description": "Optional status filter"},
            },
            "required": ["app_slug"],
        },
    },
    {
        "name": "create_issue",
        "description": "Create a new issue in an IMG Desk app with an auto-incremented identifier.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "app_slug": {"type": "string"},
                "title": {"type": "string"},
                "description": {"type": "string"},
                "issue_type": {"type": "string", "default": "bug"},
            },
            "required": ["app_slug", "title"],
        },
    },
    {
        "name": "triage_issue",
        "description": "Accept, decline, or mark an issue as duplicate (App Maintainer or Admin only).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "identifier": {"type": "string", "description": "Issue identifier (e.g., CHK-1)"},
                "action": {"type": "string", "enum": ["accept", "decline", "duplicate"]},
                "target_status": {"type": "string", "default": "todo"},
            },
            "required": ["identifier", "action"],
        },
    },
]


def execute_tool(name: str, arguments: dict, user, scopes: list[str]):
    if name == "list_issues":
        if "read" not in scopes:
            raise PermissionError("Token missing 'read' scope.")
        app = App.objects.get(slug=arguments["app_slug"])
        role = get_app_role(user, app)
        if not role:
            raise PermissionError("You do not have access to this app.")
        qs = Issue.objects.filter(app=app)
        if status_filter := arguments.get("status"):
            qs = qs.filter(status=status_filter)
        if role == "reporter":
            qs = qs.filter(reporter=user)
        data = list(qs.values("identifier", "title", "status", "priority", "issue_type")[:50])
        return {"issues": data}

    if name == "create_issue":
        if "write" not in scopes:
            raise PermissionError("Token missing 'write' scope.")
        app = App.objects.get(slug=arguments["app_slug"])
        role = get_app_role(user, app)
        if not role:
            raise PermissionError("You do not have access to this app.")
        issue = create_issue(
            app=app,
            reporter=user,
            title=arguments["title"],
            description=arguments.get("description", ""),
            issue_type=arguments.get("issue_type", Issue.IssueType.BUG),
        )
        return {"identifier": issue.identifier, "status": issue.status}

    if name == "triage_issue":
        if "write" not in scopes:
            raise PermissionError("Token missing 'write' scope.")
        issue = Issue.objects.select_related("app").get(identifier=arguments["identifier"])
        role = get_app_role(user, issue.app)
        if role not in ("admin", "app_maintainer"):
            raise PermissionError("Only App Maintainers or Admins can triage issues.")
        try:
            updated = triage_issue(
                issue=issue,
                actor=user,
                action=arguments["action"],
                target_status=arguments.get("target_status", Issue.Status.TODO),
            )
        except ValidationError as exc:
            raise ValueError("; ".join(exc.messages))
        return {"identifier": updated.identifier, "status": updated.status}

    raise KeyError(f"Unknown tool: {name}")