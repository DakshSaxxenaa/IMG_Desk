import { useState } from "react";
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
import type { Issue } from "../api/client";

interface IssueDetailProps {
  issue: Issue;
  onBack: () => void;
}

const INITIAL_SUBISSUES = [
  { id: "CHK-143", title: "Refresh token rotation test", done: true },
  { id: "CHK-144", title: "Handle expired state param", done: false },
];

export default function IssueDetail({ issue, onBack }: IssueDetailProps) {
  const [status, setStatus] = useState(issue.status);
  const [priority, setPriority] = useState(issue.priority);
  const [assignee, setAssignee] = useState(issue.assignee_email ?? "Rohan K.");
  const [subIssues, setSubIssues] = useState(INITIAL_SUBISSUES);
  const [commentText, setCommentText] = useState("");
  const [visibility, setVisibility] = useState<"public" | "internal">("internal");
  const [comments, setComments] = useState([
    {
      id: "1",
      author: "Prof. Sharma",
      initials: "PS",
      avatarCls: "bg-indigo-100 text-indigo-700",
      time: "1 hour ago",
      visibility: "public" as const,
      body: "Several faculty members in the Civil Engineering department reported this exact redirect loop when opening grade submission links from email notifications.",
      code: "",
    },
    {
      id: "2",
      author: "Rohan K.",
      initials: "RK",
      avatarCls: "bg-amber-100 text-amber-700",
      time: "35 mins ago",
      visibility: "internal" as const,
      body: "Confirmed in staging: expired sessions leave orphaned rows in oauth_states instead of rotating on re-auth. Checking active stale sessions before deploying the middleware patch:",
      code: "SELECT count(*) FROM oauth_states\nWHERE expires_at < NOW() AND consumed_at IS NULL;",
    },
  ]);

  const toggleSubIssue = (id: string) => {
    setSubIssues((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    );
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        author: "Aarav",
        initials: "AA",
        avatarCls: "bg-indigo-100 text-indigo-700",
        time: "Just now",
        visibility,
        body: commentText.trim(),
        code: "",
      },
    ]);
    setCommentText("");
  };

  const doneCount = subIssues.filter((s) => s.done).length;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white lg:flex-row lg:overflow-hidden">
      {/* Center Pane */}
      <main className="flex-1 px-4 py-6 sm:px-8 lg:overflow-y-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <button onClick={onBack} className="hover:text-slate-800 hover:underline">
            Chakra
          </button>
          <span>/</span>
          <button onClick={onBack} className="hover:text-slate-800 hover:underline">
            Issues
          </button>
          <span>/</span>
          <span className="font-mono font-medium text-slate-800">{issue.identifier}</span>
        </div>

        {/* Title */}
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
          {issue.title}
        </h1>

        {/* Description */}
        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {issue.description ||
            "When a faculty or student session cookie expires while the tab remains open, clicking any protected route triggers a redirect loop without clearing the stale oauth_state cookie."}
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

          {/* Status event */}
          <div className="mb-4 flex items-center gap-2 text-xs text-slate-500">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
              AA
            </div>
            <span>
              <strong className="font-semibold text-slate-800">Aarav</strong> moved
              status from <strong className="text-slate-700">Todo</strong> to{" "}
              <strong className="text-slate-700">In Progress</strong> • 2 hours ago
            </span>
          </div>

          <div className="space-y-4">
            {comments.map((c) => {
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
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${c.avatarCls}`}
                      >
                        {c.initials}
                      </div>
                      <span className="text-xs font-semibold text-slate-800">
                        {c.author}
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
                    <span className="text-[11px] text-slate-400">{c.time}</span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                    {c.body}
                  </p>

                  {c.code && (
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-amber-200/70 bg-white/90 p-3 font-mono text-[11px] text-slate-800">
                      {c.code}
                    </pre>
                  )}
                </div>
              );
            })}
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
                onClick={handleAddComment}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Comment
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Right Properties Panel */}
     <aside className="w-full shrink-0 border-t border-slate-200 bg-[#FAFAFA] p-5 lg:w-72 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Properties
        </h3>

        <div className="mt-4 space-y-3.5 text-xs">
          {/* Status */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Status</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="appearance-none rounded-md border border-slate-200 bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="backlog">Backlog</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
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
                onChange={(e) => setPriority(e.target.value)}
                className="appearance-none rounded-md border border-red-200 bg-red-50 py-1 pl-6 pr-6 text-xs font-medium text-red-700 outline-none"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-red-400" />
            </div>
          </div>

          {/* Assignee */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Assignee</span>
            <div className="relative">
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="appearance-none rounded-md border border-slate-200 bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="Rohan K.">Rohan K.</option>
                <option value="Aarav">Aarav</option>
                <option value="Unassigned">Unassigned</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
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

          {/* Due Date */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Due Date</span>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
              Dec 02, 2026
            </span>
          </div>

          {/* Related Issues */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Related Issues</span>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Blocks <span className="font-mono text-indigo-600">CHK-146</span>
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