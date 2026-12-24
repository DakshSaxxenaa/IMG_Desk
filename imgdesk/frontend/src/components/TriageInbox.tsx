import { useEffect, useState } from "react";
import {
  Check,
  GitMerge,
  X,
  Building2,
  Mail,
  Link as LinkIcon,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import { triageIssue, type Issue } from "../api/client";

const TYPE_STYLES: Record<string, { label: string; cls: string }> = {
  bug: { label: "Bug", cls: "bg-red-50 text-red-600" },
  content_update: { label: "Content Update", cls: "bg-blue-50 text-blue-600" },
  feature_request: { label: "Feature Request", cls: "bg-indigo-50 text-indigo-600" },
  user_data_change: { label: "User Data", cls: "bg-amber-50 text-amber-700" },
  something_is_down: { label: "Outage", cls: "bg-red-100 text-red-700" },
};

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

interface TriageInboxProps {
  issues: Issue[];
  onTriaged: () => void;
}

export default function TriageInbox({ issues, onTriaged }: TriageInboxProps) {
  const queue = issues.filter((i) => i.status === "triage");
  const [selectedId, setSelectedId] = useState<string | null>(queue[0]?.id ?? null);
  const [targetStatus, setTargetStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selected = queue.find((i) => i.id === selectedId) ?? queue[0] ?? null;

  useEffect(() => {
    if (selected) {
      setPriority(selected.priority && selected.priority !== "none" ? selected.priority : "medium");
      setError("");
    }
  }, [selected?.id]);

  const handleAction = async (action: "accept" | "duplicate" | "decline") => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await triageIssue(selected.identifier, action, targetStatus, priority);
      setSelectedId(null);
      onTriaged();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to triage issue. Check backend permissions.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-1 overflow-hidden">
      {/* Middle Column: Triage Queue */}
      <section
        className={`w-full shrink-0 flex-col border-r border-slate-200 bg-white lg:flex lg:w-80 ${
          selectedId ? "hidden" : "flex"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center border-b border-slate-200 px-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Triage Queue{" "}
            <span className="font-normal text-slate-500">({queue.length} unreviewed)</span>
          </h2>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {queue.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              All caught up! No unreviewed issues in triage.
            </p>
          ) : (
            queue.map((issue) => {
              const isActive = selected?.id === issue.id;
              const type = TYPE_STYLES[issue.issue_type] ?? {
                label: issue.issue_type,
                cls: "bg-slate-100 text-slate-600",
              };

              return (
                <button
                  key={issue.id}
                  onClick={() => setSelectedId(issue.id)}
                  className={`w-full border-l-2 px-4 py-3.5 text-left transition ${
                    isActive
                      ? "border-l-indigo-600 bg-indigo-50/50"
                      : "border-l-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-slate-500">
                      {issue.identifier}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${type.cls}`}>
                      {type.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-semibold text-slate-900">{issue.title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Reported by {issue.reporter_email.split("@")[0]} • {timeAgo(issue.created_at)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Pane: Issue Triage Detail */}
      <main
        className={`min-w-0 flex-1 flex-col overflow-y-auto bg-white lg:flex ${
          selectedId ? "flex" : "hidden"
        }`}
      >
        {!selected ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Select an issue from the queue to triage.
          </div>
        ) : (
          <>
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="mr-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Queue
              </button>
              <button
                disabled={busy}
                onClick={() => handleAction("accept")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                Accept &amp; Assign
              </button>

              <button
                disabled={busy}
                onClick={() => handleAction("duplicate")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <GitMerge className="h-3.5 w-3.5 text-slate-500" />
                Merge as Duplicate
              </button>

              <button
                disabled={busy}
                onClick={() => handleAction("decline")}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" />
                Decline
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Property Chips Bar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-6 py-2.5">
              <div className="relative">
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  className="appearance-none rounded-md border border-slate-200 bg-white py-1 pl-2.5 pr-7 text-xs font-medium text-slate-700 outline-none"
                >
                  <option value="todo">Status: Todo</option>
                  <option value="backlog">Status: Backlog</option>
                  <option value="in_progress">Status: In Progress</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              <div className="relative">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="appearance-none rounded-md border border-slate-200 bg-white py-1 pl-2.5 pr-7 text-xs font-medium text-slate-700 outline-none"
                >
                  <option value="urgent">Priority: Urgent</option>
                  <option value="high">Priority: High</option>
                  <option value="medium">Priority: Medium</option>
                  <option value="low">Priority: Low</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Issue Content */}
            <div className="max-w-3xl space-y-5 px-6 py-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-medium">{selected.identifier}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      (TYPE_STYLES[selected.issue_type] ?? { cls: "bg-slate-100 text-slate-600" }).cls
                    }`}
                  >
                    {(TYPE_STYLES[selected.issue_type] ?? { label: selected.issue_type }).label}
                  </span>
                  <span>Submitted {timeAgo(selected.created_at)}</span>
                </div>
                <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                  {selected.title}
                </h1>
              </div>

              {/* Metadata Box */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {selected.app_key}
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selected.reporter_email}
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <LinkIcon className="h-3.5 w-3.5 text-slate-400" />
                  App key: <span className="font-mono font-medium text-indigo-600">{selected.app_key}</span>
                </span>
              </div>

              {/* Description */}
              <p className="text-sm leading-relaxed text-slate-700">
                {selected.description || "No description provided by the reporter."}
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}