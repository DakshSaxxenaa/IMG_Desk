# Role-Based Access Control (RBAC) & Permission Matrix

## 1. Role Hierarchy & Scoping Model:

* **Admin**: Workspace-wide administrator with full control over all Apps, memberships, issues, and configurations.
* **App Maintainer**: Lead owner of a specific App. Manages App settings, member roles, Triage decisions, Runbook promotions, and Git documentation repositories.
* **Developer**: Active IMG contributor within a specific App. Works on issues, moves Kanban cards, handles incidents, posts internal notes, and authors workbooks.
* **Viewer**: Read-only IMG member within a specific App. Can inspect internal issues, internal comments, workbooks, runbooks, and docs without modifying state.
* **Reporter**: Campus authority or office raising requests via the Reporter Portal. Isolated strictly to their own reported issues and public replies.

> **Multi-App Note:** A single user can simultaneously hold different roles across Apps (e.g., *App Maintainer* on Chakra, *Developer* on Noticeboard, and *Reporter* when submitting a request for Channel i).

---

## 2. Master Permission Matrix

| Module / Action | Admin | App Maintainer | Developer | Viewer | Reporter |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Workspace and App Configuration** | | | | | |
| Create, edit, or delete Apps | ✅ | ❌ | ❌ | ❌ | ❌ |
| Add/remove members & assign roles within an App | ✅ | ✅ *(own App)* | ❌ | ❌ | ❌ |
| Configure App incident escalation timeout | ✅ | ✅ *(own App)* | ❌ | ❌ | ❌ |
| Create and manage App labels | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Issue Creation and Visibility** | | | | | |
| Raise an issue via Reporter Portal (any App) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create an issue directly in Developer Workspace | ✅ | ✅ | ✅ | ❌ | ❌ |
| View **all** issues within an App | ✅ | ✅ | ✅ | ✅ | ❌ |
| View **only own** raised issues | ✅ | ✅ | ✅ | ✅ | ✅ |
| Reopen a resolved issue they originally raised | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Triage & Issue Workflow** | | | | | |
| Triage Inbox: Accept, Decline, or Merge duplicate issues | ✅ | ✅ | ❌ | ❌ | ❌ |
| Update issue status, priority, assignee, due date, labels | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create sub-issues and link related issues | ✅ | ✅ | ✅ | ❌ | ❌ |
| Drag-and-drop cards on Kanban board | ✅ | ✅ | ✅ | ❌ | ❌ |
| Close an Incident issue | ✅ *(requires workbook)* | ✅ *(requires workbook)* | ✅ *(requires workbook)* | ❌ | ❌ |
| **Comments & Attachments** | | | | | |
| View **Public** comments & attachments | ✅ | ✅ | ✅ | ✅ | ✅ *(own issues)* |
| Post **Public** comments & attachments | ✅ | ✅ | ✅ | ❌ | ✅ *(own issues)* |
| View **Internal** (IMG-only) comments & attachments | ✅ | ✅ | ✅ | ✅ | ❌ |
| Post **Internal** (IMG-only) comments & attachments | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Incident Management** | | | | | |
| Declare an Incident (`SEV1`–`SEV3`) on an issue | ✅ | ✅ | ✅ | ❌ | ❌ |
| Trigger an Incident via *"Something is Down"* | ✅ | ✅ | ✅ | ✅ | ✅ |
| Acknowledge an active Incident (stops escalation timer) | ✅ | ✅ | ✅ *(if assignee)* | ❌ | ❌ |
| Post live Incident timeline updates (`Investigating`–`Resolved`) | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Knowledge Base (Workbooks, Runbooks & Docs)** | | | | | |
| View Workbooks, Runbooks, and App Docs | ✅ | ✅ | ✅ | ✅ | ❌ |
| Create, edit, and publish structured Workbooks | ✅ | ✅ | ✅ | ❌ | ❌ |
| Promote a Workbook (or section) into App Runbook | ✅ | ✅ | ❌ | ❌ | ❌ |
| Link Git repositories & trigger Markdown Doc syncs | ✅ | ✅ | ❌ | ❌ | ❌ |
| Author or edit in-app Markdown Docs | ✅ | ✅ | ✅ | ❌ | ❌ |
| **MCP Server & Personal Access Tokens** | | | | | |
| Generate / revoke Personal Access Tokens (`read` / `write`) | ✅ | ✅ | ✅ | ✅ *(read only)* | ❌ |
| Execute MCP Read Tools (`list_issues`, `search_workbooks`, etc.) | ✅ | ✅ | ✅ | ✅ | ❌ |
| Execute MCP Write Tools (`update_issue`, `draft_workbook`, etc.) | ✅ | ✅ | ✅ | ❌ | ❌ |

---

## 3. Object-Level Security & Visibility Rules

1. **Reporter Data Isolation:**
   * Reporters can only query issues.
   * Internal developer workflow states (`Triage`, `Backlog`, `Todo`, `In Progress`, `In Review`, `Done`, `Cancelled`) are abstracted into three external statuses (`Received`, `In Progress`, `Resolved`).
   
2. **Mandatory Workbook Enforcement on Incidents:**
   * Regardless of role (`Admin`, `App Maintainer`, or `Developer`), the service layer blocks transitioning an Incident issue to `Done` (or resolving the Incident) unless an associated `Workbook` exists for that issue.
3. **MCP Permission Inheritance:**
   * Every MCP request authenticates via a hashed Personal Access Token (`PAT`), validates token expiry/revocation and `read`/`write` scopes, and executes through the exact same Django service-layer permission checks as the REST API.