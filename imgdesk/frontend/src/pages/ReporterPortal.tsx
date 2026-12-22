import { useState, useRef, type FormEvent, type DragEvent } from "react";
import {
  Layers,
  Bug,
  FilePenLine,
  UserCog,
  Lightbulb,
  AlertTriangle,
  Link as LinkIcon,
  Bold,
  Code,
  FilePlus2,
  Image as ImageIcon,
  X,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { createIssue, type Issue } from "../api/client";

const APPS = [
  { slug: "chakra", name: "Chakra — Academic & Student Portal", key: "CHK" },
  { slug: "channeli", name: "Channeli — Campus Intranet", key: "CHN" },
  { slug: "omniport", name: "Omniport — Portal Framework", key: "OMN" },
];

const ISSUE_TYPES = [
  { id: "bug", label: "Bug", icon: Bug, danger: false },
  { id: "content_update", label: "Content Update", icon: FilePenLine, danger: false },
  { id: "user_data_change", label: "User Data Change", icon: UserCog, danger: false },
  { id: "feature_request", label: "Feature Request", icon: Lightbulb, danger: false },
  { id: "outage", label: "Something is Down", icon: AlertTriangle, danger: true },
] as const;

interface ReporterPortalProps {
  issues: Issue[];
  onIssueCreated: () => void;
}

export default function ReporterPortal({ issues, onIssueCreated }: ReporterPortalProps) {
  const [activeTab, setActiveTab] = useState<"raise" | "mine">("raise");
  const [appSlug, setAppSlug] = useState(APPS[0].slug);
  const [issueType, setIssueType] = useState<string>("bug");
  const [title, setTitle] = useState("");
  const [affectedUrl, setAffectedUrl] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...dropped]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${Math.round(bytes / 1024)} KB`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFeedback({ type: "err", text: "Please enter an issue title." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await createIssue({
        app_slug: appSlug,
        title: title.trim(),
        description: description.trim(),
        issue_type: issueType === "outage" ? "bug" : issueType,
        priority: issueType === "outage" ? "urgent" : "none",
        // affected_url can be sent once added to client.ts payload
      });
      setTitle("");
      setAffectedUrl("");
      setDescription("");
      setFiles([]);
      setFeedback({ type: "ok", text: `Issue ${created.identifier} submitted successfully!` });
      onIssueCreated();
    } catch {
      setFeedback({ type: "err", text: "Failed to submit issue. Make sure you are signed in." });
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "resolved":
      case "done":
        return { label: "Resolved", cls: "bg-emerald-50 text-emerald-700" };
      case "in_progress":
        return { label: "In Progress", cls: "bg-amber-50 text-amber-700" };
      default:
        return { label: "Received", cls: "bg-slate-100 text-slate-600" };
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-10 h-14 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight">IMG Desk</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Reporter Portal
            </span>
          </div>

          {/* Center Tabs */}
          <nav className="flex h-full items-center gap-6">
            <button
              onClick={() => setActiveTab("raise")}
              className={`flex h-full items-center border-b-2 px-1 text-sm font-medium transition ${
                activeTab === "raise"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Raise an Issue
            </button>
            <button
              onClick={() => setActiveTab("mine")}
              className={`flex h-full items-center border-b-2 px-1 text-sm font-medium transition ${
                activeTab === "mine"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              My Issues ({issues.length})
            </button>
          </nav>

          {/* User */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-semibold text-indigo-700">
                PS
              </div>
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                Prof. Sharma
              </span>
            </div>
            <button
              title="Log out"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === "raise" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Report Form */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Report an Issue or Outage
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Submit an issue directly to the IMG engineering team. You can track status updates
                in your portal.
              </p>

              {feedback && (
                <div
                  className={`mt-4 rounded-lg border px-3.5 py-2.5 text-sm ${
                    feedback.type === "ok"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Select App */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Select App
                  </label>
                  <div className="relative">
                    <select
                      value={appSlug}
                      onChange={(e) => setAppSlug(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      {APPS.map((app) => (
                        <option key={app.slug} value={app.slug}>
                          {app.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Issue Type */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    Issue Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ISSUE_TYPES.map((t) => {
                      const Icon = t.icon;
                      const selected = issueType === t.id;
                      const base =
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition";
                      const style = t.danger
                        ? selected
                          ? "border-red-500 bg-red-100 text-red-700 ring-2 ring-red-100"
                          : "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                        : selected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";

                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setIssueType(t.id)}
                          className={`${base} ${style}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Issue Title */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Issue Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Grade sheet PDF download fails on semester portal"
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                {/* Affected URL */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Affected URL (Optional)
                  </label>
                  <div className="relative">
                    <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      value={affectedUrl}
                      onChange={(e) => setAffectedUrl(e.target.value)}
                      placeholder="https://chakra.iitr.ac.in/grades"
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <div className="overflow-hidden rounded-lg border border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-1.5">
                      <div className="flex items-center gap-2 text-slate-500">
                        <button type="button" className="rounded p-1 hover:bg-slate-200">
                          <Bold className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 hover:bg-slate-200">
                          <Code className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 hover:bg-slate-200">
                          <LinkIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400">Markdown supported</span>
                    </div>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what happened, steps to reproduce, or which student/faculty accounts are affected..."
                      className="w-full resize-y bg-white p-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none"
                    />
                  </div>
                </div>

                {/* Attachments */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Attachments
                  </label>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center transition hover:border-indigo-400"
                  >
                    <FilePlus2 className="mb-2 h-5 w-5 text-slate-400" />
                    <p className="text-xs text-slate-500">
                      Drag &amp; drop screenshots, PDFs, or logs here, or{" "}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        browse files
                      </button>
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                        }
                      }}
                    />
                  </div>

                  {files.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {files.map((file, idx) => (
                        <span
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                        >
                          <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
                          {file.name} ({formatSize(file.size)})
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="ml-0.5 text-slate-400 hover:text-slate-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submit */}
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Submit Issue"}
                  </button>
                </div>
              </form>
            </section>

            {/* Right Column: My Recent Issues */}
            <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">My Recent Issues</h2>
                <button
                  onClick={() => setActiveTab("mine")}
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="space-y-3">
                {issues.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                    You haven&apos;t reported any issues yet.
                  </p>
                ) : (
                  issues.slice(0, 4).map((issue) => {
                    const badge = statusBadge(issue.status);
                    return (
                      <div
                        key={issue.id}
                        className="rounded-lg border border-slate-200 bg-white p-3.5 transition hover:border-slate-300"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-medium text-slate-500">
                              {issue.identifier}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {issue.app_key}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <p className="mt-2 text-xs font-semibold text-slate-800">{issue.title}</p>

                        {(issue.status === "resolved" || issue.status === "done") && (
                          <button className="mt-2.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
                            Reopen Issue
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        ) : (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-semibold text-slate-900">My Reported Issues</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {issues.map((issue) => {
                const badge = statusBadge(issue.status);
                return (
                  <div key={issue.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <span className="mr-2 font-mono text-xs font-medium text-slate-500">
                        {issue.identifier}
                      </span>
                      <span className="text-sm font-medium text-slate-800">{issue.title}</span>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}