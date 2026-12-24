import { useEffect, useState, useCallback } from "react";
import {
  FileText,
  Image as ImageIcon,
  Plus,
  Lock,
  Paperclip,
  ChevronDown,
  BookOpen,
  AlertOctagon,
  Check,
  AlertCircle,
} from "lucide-react";
import {
  type Issue,
  type Comment,
  type IssueActivity,
  fetchComments,
  addComment,
  fetchIssueActivity,
  updateIssue,
} from "../api/client";

interface IssueDetailProps {
  issue: Issue;
  onBack: () => void;
  onUpdated?: () => void;
}

const INITIAL_SUBISSUES = [
  { id: "CHK-143", title: "Refresh token rotation test", done: true },
  { id: "CHK-144", title: "Handle expired state param", done: false },
];

function getInitials(nameOrEmail: string): string {
  const clean = nameOrEmail.split("@")[0].trim();
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "??";
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function formatActivityText(a: IssueActivity): string {
  const actor = a.actor_email.split("@")[0];
  const meta = a.metadata || {};
  if (a.action === "status_changed") {
    return `${actor} moved status from ${String(meta.from ?? "")} to ${String(meta.to ?? "")}`;
  }
  if (a.action === "priority_changed") {
    return `${actor} changed priority from ${String(meta.from ?? "")} to ${String(meta.to ?? "")}`;
  }
  if (a.action === "commented") {
    return `${actor} added a ${String(meta.visibility ?? "public")} comment`;
  }
  return `${actor} • ${a.action.replace(/_/g, " ")}`;
}

export default function IssueDetail({ issue, onBack, onUpdated }: IssueDetailProps) {
  const [status, setStatus] = useState(issue.status);
  const [priority, setPriority] = useState(issue.priority);
  const [assignee, setAssignee] = useState(issue.assignee_email ?? "Unassigned");
  const [subIssues, setSubIssues] = useState(INITIAL_SUBISSUES);

  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<IssueActivity[]>([]);
  const [commentText, setCommentText] = useState("");
  const [visibility, setVisibility] = useState<"public" | "internal">("internal");
  const [posting, setPosting] = useState(false);
  const [savingProp, setSavingProp] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setStatus(issue.status);
    setPriority(issue.priority);
    setAssignee(issue.assignee_email ?? "Unassigned");
  }, [issue]);

  const loadFeed = useCallback(async () => {
    try {
      const [cData, aData] = await Promise.all([
        fetchComments(issue.identifier),
        fetchIssueActivity(issue.identifier),
      ]);
      setComments(cData);
      setActivities(aData);
    } catch {
      // Keep UI responsive even if feed fetch fails
    }
  }, [issue.identifier]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const toggleSubIssue = (id: string) => {
    setSubIssues((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    );
  };

  const handleStatusChange = async (nextStatus: string) => {
    const prev = status;
    setStatus(nextStatus);
    setSavingProp(true);
    setError("");
    try {
      await updateIssue(issue.identifier, { status: nextStatus });
      await loadFeed();
      onUpdated?.();
    } catch {
      setStatus(prev);
      setError("Failed to update status.");
    } finally {
      setSavingProp(false);
    }
  };

  const handlePriorityChange = async (nextPriority: string) => {
    const prev = priority;
    setPriority(nextPriority);
    setSavingProp(true);
    setError("");
    try {
      await updateIssue(issue.identifier, { priority: nextPriority });
      await loadFeed();
      onUpdated?.();
    } catch {
      setPriority(prev);
      setError("Failed to update priority.");
    } finally {
      setSavingProp(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || posting) return;
    setPosting(true);
    setError("");
    try {
      const newComment = await addComment(
        issue.identifier,
        commentText.trim(),
        visibility
      );
      setComments((prev) => [...prev, newComment]);
      setCommentText("");
      await loadFeed();
    } catch {
      setError("Failed to post comment.");
    } finally {
      setPosting(false);
    }
  };

  const doneCount = subIssues.filter((s) => s.done).length;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white lg:flex-row lg:overflow-hidden">
      {/* Center Pane */}
      <main className="flex-1 px-4 py-6 sm:px-8 lg:overflow-y-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <button onClick={onBack} className="hover:text-slate-800 hover:underline">
            {issue.app_key || "Chakra"}
          </button>
          <span>/</span>
          <button onClick={onBack} className="hover:text-slate-800 hover:underline">
            Issues
          </button>
          <span>/</span>
          <span className="font-mono font-medium text-slate-800">{issue.identifier}</span>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Title */}
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
          {issue.title}
        </h1>

        {/* Description */}
        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {issue.description || "No description provided."}
        </p>

        {/* Attachments */}
        <div className="mt-5 flex flex-wrap gap-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-xs">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-500">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-800">nginx-trace.log</p>
              <p className="text-[10px] text-slate-400">18.4 KB</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-xs">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-50 text-indigo-500">
              <ImageIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-800">network-har.png</p>
              <p className="text-[10px] text-slate-400">312 KB</p>
            </div>
          </div>
        </div>

        {/* Sub-issues */}
        <section className="mt-8 border-t border-slate-100 pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-800">
              Sub-issues{" "}
              <span className="font-normal text-slate-400">
                ({doneCount}/{subIssues.length})
              </span>
            </h2>
            <button className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
              <Plus className="h-3.5 w-3.5" />
              Add sub-issue
            </button>
          </div>

          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {subIssues.map((sub) => (
              <button
                key={sub.id}
                onClick={() => toggleSubIssue(sub.id)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs transition hover:bg-slate-50"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    sub.done
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {sub.done && <Check className="h-2.5 w-2.5" />}
                </span>
                <span className="font-mono text-[11px] font-medium text-slate-400">
                  {sub.id}
                </span>
                <span
                  className={`font-medium ${
                    sub.done ? "text-slate-400 line-through" : "text-slate-800"
                  }`}
                >
                  {sub.title}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Activity & Comments */}
        <section className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="mb-4 text-xs font-semibold text-slate-800">
            Activity &amp; Comments
          </h2>

          {/* Activity events */}
          {activities.length > 0 && (
            <div className="mb-4 space-y-2">
              {activities.map((a) => (
                <div key={a.id} className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                    {getInitials(a.actor_email)}
                  </div>
                  <span>
                    {formatActivityText(a)} • {formatRelativeTime(a.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Comments */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-400">
                No comments yet. Start the discussion below.
              </p>
            ) : (
              comments.map((c) => {
                const isInternal = c.visibility === "internal";
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-4 ${
                      isInternal
                        ? "border-amber-200 bg-amber-50/70"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${
                            isInternal
                              ? "bg-amber-100 text-amber-700"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {getInitials(c.author_name || c.author_email)}
                        </div>
                        <span className="text-xs font-semibold text-slate-800">
                          {c.author_name || c.author_email}
                        </span>
                        {isInternal ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            <Lock className="h-2.5 w-2.5" />
                            Internal (IMG Only)
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Public (Visible to Reporter)
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(c.created_at)}
                      </span>
                    </div>

                    <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                      {c.body}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Comment Composer */}
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
            <textarea
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment... Use @ to mention"
              className="w-full resize-none p-3.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none"
            />
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                </button>
                <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setVisibility("public")}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      visibility === "public"
                        ? "bg-emerald-50 text-emerald-700"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Public
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility("internal")}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      visibility === "internal"
                        ? "bg-amber-50 text-amber-800"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <Lock className="h-2.5 w-2.5" />
                    Internal
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={posting || !commentText.trim()}
                onClick={handleAddComment}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {posting ? "Posting..." : "Comment"}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Right Properties Panel */}
      <aside className="w-full shrink-0 border-t border-slate-200 bg-[#FAFAFA] p-5 lg:w-72 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Properties
          </h3>
          {savingProp && (
            <span className="text-[10px] font-medium text-indigo-600">Saving...</span>
          )}
        </div>

        <div className="mt-4 space-y-3.5 text-xs">
          {/* Status */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Status</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="appearance-none rounded-md border border-slate-200 bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="triage">Triage</option>
                <option value="backlog">Backlog</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {/* Priority */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Priority</span>
            <div className="relative">
              <AlertCircle className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-red-500" />
              <select
                value={priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="appearance-none rounded-md border border-red-200 bg-red-50 py-1 pl-6 pr-6 text-xs font-medium text-red-700 outline-none"
              >
                <option value="none">None</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-red-400" />
            </div>
          </div>

          {/* Assignee */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Assignee</span>
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800">
              {assignee}
            </span>
          </div>

          {/* Labels */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Labels</span>
            <div className="flex gap-1">
              <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                auth
              </span>
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600">
                backend
              </span>
            </div>
          </div>

          {/* Reporter */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Reporter</span>
            <span className="truncate max-w-[140px] rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {issue.reporter_email || "—"}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2 border-t border-slate-200 pt-5">
          <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50">
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            Open Draft Workbook
          </button>

          <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100">
            <AlertOctagon className="h-3.5 w-3.5" />
            Escalate to Incident
          </button>
        </div>
      </aside>
    </div>
  );
}