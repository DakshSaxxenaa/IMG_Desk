import hashlib
import json
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from apps.accounts.models import PersonalAccessToken
from .tools import MCP_TOOLS, execute_tool

PROTOCOL_VERSION = "2026-07-28"


def _authenticate_pat(request):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    raw_token = auth_header.split(" ", 1)[1].strip()
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()

    pat = (
        PersonalAccessToken.objects.select_related("user")
        .filter(token_hash=token_hash, revoked_at__isnull=True, expires_at__gt=timezone.now())
        .first()
    )
    if pat:
        pat.last_used_at = timezone.now()
        pat.save(update_fields=["last_used_at"])
    return pat


def _rpc_error(req_id, code: int, message: str, status: int = 400):
    return JsonResponse(
        {"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": message}},
        status=status,
    )


@csrf_exempt
def mcp_endpoint(request):
    if request.method != "POST":
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    pat = _authenticate_pat(request)
    if not pat:
        return _rpc_error(None, -32001, "Invalid or expired Personal Access Token", status=401)

    try:
        payload = json.loads(request.body)
    except json.JSONDecodeError:
        return _rpc_error(None, -32700, "Parse error")

    req_id = payload.get("id")
    method = payload.get("method")
    params = payload.get("params", {})

    if req_id is None:
        return _rpc_error(None, -32600, "Request ID is required")

    if method == "server/discover":
        return JsonResponse({
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": PROTOCOL_VERSION,
                "serverInfo": {"name": "img-desk-mcp", "version": "1.0.0"},
                "capabilities": {"tools": {}},
            },
        })

    if method == "tools/list":
        return JsonResponse({
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {"tools": MCP_TOOLS},
        })

    if method == "tools/call":
        tool_name = params.get("name")
        arguments = params.get("arguments", {})
        try:
            output = execute_tool(tool_name, arguments, pat.user, pat.scopes or [])
            return JsonResponse({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(output)}],
                },
            })
        except PermissionError as exc:
            return _rpc_error(req_id, -32003, str(exc), status=403)
        except KeyError as exc:
            return _rpc_error(req_id, -32601, str(exc), status=404)
        except Exception as exc:
            return _rpc_error(req_id, -32000, str(exc), status=400)

    return _rpc_error(req_id, -32601, f"Method not found: {method}", status=404)