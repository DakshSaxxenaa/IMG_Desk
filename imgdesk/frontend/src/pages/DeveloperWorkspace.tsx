import { useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { updateIssue, type CurrentUser, type Issue } from "../api/client";
import TriageInbox from "../components/TriageInbox";
import IncidentResponse from "../components/IncidentResponse";
import WorkbookEditor from "../components/WorkbookEditor";
import IssueDetail from "../components/IssueDetail";
import {
  ChevronsUpDown,
  Inbox,
  LayoutGrid,
  List as ListIcon,
  Layers,
  AlertOctagon,
  BookOpen,
  FileText,
  Bell,
  KeyRound,
  Plus,
  Search,
  SignalHigh,
  SignalMedium,
  SignalLow,
  AlertCircle,
  User as UserIcon,
  Tag,
  GitBranch,
  Circle,
  CircleDot,
  Clock,
  Eye,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Menu,
  X,
  LogOut,
} from "lucide-react";

const COLUMNS = [
  { id: "backlog", label: "Backlog", icon: Circle, iconCls: "text-slate-400" },
  { id: "todo", label: "Todo", icon: CircleDot, iconCls: "text-slate-600" },
  {
    id: "in_progress",
    label: "In Progress",
    icon: Clock,
    iconCls: "text-amber-500",
  },
  {
    id: "in_review",
    label: "In Review",
    icon: Eye,
    iconCls: "text-indigo-500",
  },
  {
    id: "done",
    label: "Done",
    icon: CheckCircle2,
    iconCls: "text-emerald-500",
  },
] as const;

const PRIORITY_ICON: Record<string, { icon: typeof AlertCircle; cls: string }> =
  {
    urgent: { icon: AlertCircle, cls: "text-red-500" },
    high: { icon: SignalHigh, cls: "text-amber-500" },
    medium: { icon: SignalMedium, cls: "text-amber-500" },
    low: { icon: SignalLow, cls: "text-slate-400" },
    none: { icon: SignalLow, cls: "text-slate-300" },
  };

const AVATAR_COLORS = [
  "bg-indigo-100 text-indigo-700",
  "bg-amber-100 text-amber-700",
  "bg-emerald-100 text-emerald-700",
  "bg-rose-100 text-rose-700",
];

function getInitials(email: string | null) {
  if (!email) return "—";
  const name = email.split("@")[0];
  return name.slice(0, 2).toUpperCase();
}

function getAvatarColor(email: string | null) {
  if (!email) return "bg-slate-100 text-slate-500";
  const idx = email.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

interface DeveloperWorkspaceProps {
  user: CurrentUser;
  issues: Issue[];
  onSwitchToReporter?: () => void;
  onRefresh?: () => void;
  onLogout?: () => void;
}

export default function DeveloperWorkspace({
  user,
  issues,
  onSwitchToReporter,
  onRefresh,
  onLogout,
}: DeveloperWorkspaceProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [activeMobileCol, setActiveMobileCol] = useState("todo");
  const [boardError, setBoardError] = useState("");

  const moveIssue = async (identifier: string, targetStatus: string) => {
    const issue = issues.find((i) => i.identifier === identifier);
    if (!issue || issue.status === targetStatus) return;

    setBoardError("");
    try {
      await updateIssue(issue.identifier, { status: targetStatus });
      onRefresh?.();
    } catch {
      setBoardError(
        `Failed to move ${issue.identifier} to ${targetStatus.replace("_", " ")}.`,
      );
    }
  };

  const handleDrop = async (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: string,
  ) => {
    e.preventDefault();
    setDragOverCol(null);
    const id = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    if (!id) return;
    await moveIssue(id, targetStatus);
  };

  const activeNav = pathname.startsWith("/triage")
    ? "triage"
    : pathname.startsWith("/incidents")
      ? "incidents"
      : pathname.startsWith("/runbook")
        ? "runbook"
        : pathname.startsWith("/docs")
          ? "docs"
          : "issues";

  const issueIdFromUrl = pathname.startsWith("/issues/")
    ? pathname.replace("/issues/", "")
    : null;
  const selectedIssue = issueIdFromUrl
    ? (issues.find((i) => i.identifier === issueIdFromUrl) ?? null)
    : null;

  const setActiveNav = (tab: string) => {
    navigate(`/${tab}`);
    setSidebarOpen(false);
  };

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      const matchesSearch =
        issue.title.toLowerCase().includes(search.toLowerCase()) ||
        issue.identifier.toLowerCase().includes(search.toLowerCase());
      const matchesPriority =
        priorityFilter === "all" || issue.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [issues, search, priorityFilter]);

  const triageCount = issues.filter((i) => i.status === "triage").length;

  return (
    <div className="flex h-screen overflow-hidden bg-white text-slate-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar (Collapsible drawer on mobile, static on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-[#FAFAFA] p-3 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Mobile Close + App Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="flex flex-1 items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left shadow-xs transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                  <GraduationCap className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">
                  Chakra (CHK)
                </span>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 lg:hidden"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Main Nav */}
          <nav className="mt-4 space-y-0.5">
            <button
              onClick={() => setActiveNav("triage")}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                activeNav === "triage"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-slate-400" />
                Triage
              </span>
              {triageCount > 0 && (
                <span className="text-[11px] font-semibold text-indigo-600">
                  {triageCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNav("issues")}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                activeNav === "issues"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                Issues
              </span>
            </button>

            <button
              onClick={() => setActiveNav("incidents")}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                activeNav === "incidents"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-slate-400" />
                Incidents
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />1
              </span>
            </button>

            <button
              onClick={() => setActiveNav("runbook")}
              className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                activeNav === "runbook"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <BookOpen className="h-4 w-4 text-slate-400" />
              Runbook
            </button>

            <button
              onClick={() => setActiveNav("docs")}
              className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                activeNav === "docs"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileText className="h-4 w-4 text-slate-400" />
              Docs
            </button>
          </nav>
        </div>

        {/* Footer */}
        <div className="space-y-0.5 border-t border-slate-200 pt-3">
          <button className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
            <span className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-400" />
              Notifications
            </span>
            <span className="text-[11px] text-slate-500">2</span>
          </button>

          <button className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
            <KeyRound className="h-4 w-4 text-slate-400" />
            API &amp; MCP Tokens
          </button>

          <div className="mt-2 flex items-center justify-between gap-1 rounded-md px-2 py-1.5">
            <button
              onClick={onSwitchToReporter}
              title="Click to switch to Reporter Portal"
              className="flex min-w-0 flex-1 items-center gap-2 text-left hover:opacity-80"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-semibold text-indigo-700">
                {getInitials(user.email || user.username)}
              </div>
              <span className="truncate text-[11px] font-medium text-slate-700">
                {user.first_name || user.username}
              </span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile Top Bar for non-Issues views */}
        {activeNav !== "issues" && (
          <div className="flex h-12 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold capitalize text-slate-900">
              {activeNav}
            </span>
          </div>
        )}

        {activeNav === "triage" ? (
          <TriageInbox issues={issues} onTriaged={() => onRefresh?.()} />
        ) : activeNav === "incidents" ? (
          <IncidentResponse />
        ) : activeNav === "runbook" ? (
          <WorkbookEditor />
        ) : selectedIssue ? (
          <IssueDetail
            issue={selectedIssue}
            onBack={() => navigate("/issues")}
            onUpdated={() => onRefresh?.()}
          />
        ) : (
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Header */}
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 sm:px-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <h1 className="text-base font-semibold text-slate-900">
                  Issues
                </h1>

                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    onClick={() => setView("list")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      view === "list"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <ListIcon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">List</span>
                  </button>
                  <button
                    onClick={() => setView("board")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      view === "board"
                        ? "bg-white text-indigo-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Board</span>
                  </button>
                </div>
              </div>

              <button
                onClick={onSwitchToReporter}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:px-3.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Issue</span>
              </button>
            </header>

            {/* Filter Bar */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 sm:px-6">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter issues..."
                  className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="relative">
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="appearance-none rounded-md border border-slate-200 bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none hover:bg-slate-50"
                >
                  <option value="all">Priority</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              <button className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                Assignee
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              <button className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Tag className="h-3.5 w-3.5 text-slate-400" />
                Labels
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              <button className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <GitBranch className="h-3.5 w-3.5 text-slate-400" />
                Issue Type
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
            </div>

            {/* Board / List Area */}
            {view === "board" ? (
              <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                {boardError && (
                  <div className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 sm:mx-6">
                    {boardError}
                  </div>
                )}

                {/* Mobile status tabs */}
                <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-white px-4 py-2 lg:hidden">
                  {COLUMNS.map((col) => {
                    const count = filteredIssues.filter(
                      (i) => i.status === col.id,
                    ).length;
                    const isActive = activeMobileCol === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => setActiveMobileCol(col.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                          isActive
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        <span>{col.label}</span>
                        <span
                          className={`rounded-full px-1.5 text-[10px] ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-white text-slate-500"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Mobile single-column view */}
                <main className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4 lg:hidden">
                  {filteredIssues.filter((i) => i.status === activeMobileCol)
                    .length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 px-3 py-8 text-center text-xs text-slate-400">
                      No issues in{" "}
                      {COLUMNS.find((c) => c.id === activeMobileCol)?.label}.
                    </div>
                  ) : (
                    filteredIssues
                      .filter((i) => i.status === activeMobileCol)
                      .map((issue) => {
                        const p =
                          PRIORITY_ICON[issue.priority] || PRIORITY_ICON.none;
                        const PIcon = p.icon;
                        return (
                          <div
                            key={issue.id}
                            onClick={() =>
                              navigate(`/issues/${issue.identifier}`)
                            }
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-indigo-300"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] font-medium text-slate-400">
                                {issue.identifier}
                              </span>
                              <PIcon className={`h-3.5 w-3.5 ${p.cls}`} />
                            </div>

                            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-slate-800">
                              {issue.title}
                            </p>

                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                  {issue.issue_type}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {formatDate(issue.created_at)}
                                </span>
                              </div>

                              <div
                                className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold ${getAvatarColor(
                                  issue.assignee_email,
                                )}`}
                              >
                                {getInitials(issue.assignee_email)}
                              </div>
                            </div>

                            <div
                              className="mt-2.5 border-t border-slate-100 pt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <select
                                value={issue.status}
                                onChange={(e) =>
                                  moveIssue(issue.identifier, e.target.value)
                                }
                                className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                              >
                                {COLUMNS.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    Move to: {c.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })
                  )}
                </main>

                {/* Desktop multi-column drag-and-drop board */}
                <main className="hidden flex-1 gap-4 overflow-x-auto px-4 py-4 sm:px-6 lg:flex">
                  {COLUMNS.map((col) => {
                    const ColIcon = col.icon;
                    const colIssues = filteredIssues.filter(
                      (i) => i.status === col.id,
                    );
                    const isOver = dragOverCol === col.id;

                    return (
                    <div
                        key={col.id}
                        onDragEnter={(e) => {
                          e.preventDefault();
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverCol !== col.id) setDragOverCol(col.id);
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setDragOverCol(null);
                          }
                        }}
                        onDrop={(e) => handleDrop(e, col.id)}
                        className={`flex w-72 shrink-0 flex-col rounded-xl p-1 transition ${
                          isOver ? "bg-indigo-50/50 ring-2 ring-indigo-300" : ""
                        }`}
                      >
                        {/* Column Header */}
                        <div className="mb-3 flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5">
                          <div className="flex items-center gap-2">
                            <ColIcon
                              className={`h-3.5 w-3.5 ${col.iconCls}`}
                            />
                            <span className="text-xs font-semibold text-slate-800">
                              {col.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400">
                              ({colIssues.length})
                            </span>
                          </div>
                          <button
                            onClick={onSwitchToReporter}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Cards */}
                        <div className="flex-1 space-y-2.5 overflow-y-auto pb-4">
                          {colIssues.map((issue) => {
                            const p =
                              PRIORITY_ICON[issue.priority] ||
                              PRIORITY_ICON.none;
                            const PIcon = p.icon;
                            return (
                              <div
                                key={issue.id}
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    "text/plain",
                                    issue.identifier,
                                  );
                                  e.dataTransfer.effectAllowed = "move";
                                  setDraggingId(issue.identifier);
                                }}
                                onDragEnd={() => {
                                  setDraggingId(null);
                                  setDragOverCol(null);
                                }}
                                onClick={() =>
                                  navigate(`/issues/${issue.identifier}`)
                                }
                                className={`cursor-pointer rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-indigo-300 ${
                                  draggingId === issue.identifier
                                    ? "opacity-50"
                                    : ""
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[11px] font-medium text-slate-400">
                                    {issue.identifier}
                                  </span>
                                  <PIcon className={`h-3.5 w-3.5 ${p.cls}`} />
                                </div>

                                <p className="mt-1.5 text-[13px] font-semibold leading-snug text-slate-800">
                                  {issue.title}
                                </p>

                                <div className="mt-3 flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                      {issue.issue_type}
                                    </span>
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                      {formatDate(issue.created_at)}
                                    </span>
                                  </div>

                                  <div
                                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold ${getAvatarColor(
                                      issue.assignee_email,
                                    )}`}
                                  >
                                    {getInitials(issue.assignee_email)}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </main>
              </div>
            ) : (
              <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {filteredIssues.map((issue) => (
                    <div
                      key={issue.id}
                      onClick={() => navigate(`/issues/${issue.identifier}`)}
                      className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-16 shrink-0 font-mono font-medium text-slate-400">
                          {issue.identifier}
                        </span>
                        <span className="truncate font-semibold text-slate-800">
                          {issue.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                          {issue.status}
                        </span>
                        <span className="hidden text-slate-400 sm:inline">
                          {formatDate(issue.created_at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </main>
            )}
          </div>
        )}
      </div>
    </div>
  );
}