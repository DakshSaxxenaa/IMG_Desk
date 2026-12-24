import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ShieldCheck,
  BookOpen,
  Lock,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import {
  acknowledgeIncident,
  fetchIncidents,
  postIncidentUpdate,
  resolveIncident,
  type Incident,
} from "../api/client";

const STATUS_STYLES: Record<string, { badgeCls: string; dotCls: string; label: string }> = {
  investigating: { badgeCls: "bg-amber-50 text-amber-700", dotCls: "bg-amber-500", label: "Investigating" },
  identified: { badgeCls: "bg-indigo-50 text-indigo-700", dotCls: "bg-indigo-500", label: "Identified" },
  monitoring: { badgeCls: "bg-blue-50 text-blue-700", dotCls: "bg-blue-500", label: "Monitoring" },
  resolved: { badgeCls: "bg-emerald-50 text-emerald-700", dotCls: "bg-emerald-500", label: "Resolved" },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }) + " IST";
}

function formatDuration(startIso: string, endIso?: string | null) {
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const total = Math.max(0, Math.floor((end - new Date(startIso).getTime()) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

export default function IncidentResponse() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [workbookReady, setWorkbookReady] = useState(false);
  const [updateStatus, setUpdateStatus] = useState("investigating");
  const [updateText, setUpdateText] = useState("");
  const [, setTick] = useState(0);

  const load = async () => {
    try {
      const data = await fetchIncidents();
      setIncidents(data);
      if (!selectedId && data.length > 0) setSelectedId(data[0].id);
    } catch {
      setError("Failed to load incidents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const active = incidents.find((i) => i.id === selectedId) ?? incidents[0] ?? null;

  const replaceIncident = (updated: Incident) => {
    setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  };

  const handleAck = async () => {
    if (!active) return;
    setBusy(true);
    setError("");
    try {
      replaceIncident(await acknowledgeIncident(active.id));
    } catch {
      setError("Failed to acknowledge incident.");
    } finally {
      setBusy(false);
    }
  };

  const handlePostUpdate = async () => {
    if (!active || !updateText.trim()) return;
    setBusy(true);
    setError("");
    try {
      replaceIncident(await postIncidentUpdate(active.id, updateStatus, updateText.trim()));
      setUpdateText("");
    } catch {
      setError("Failed to post update.");
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async () => {
    if (!active) return;
    setBusy(true);
    setError("");
    try {
      replaceIncident(await resolveIncident(active.id));
    } catch {
      setError("Failed to resolve incident.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
        Loading incidents...
      </div>
    );
  }

  if (!active) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-slate-500">
        No incidents declared yet. Create one in Django Admin or via the API to start tracking.
      </div>
    );
  }

  const isResolved = active.status === "resolved";
  const isAck = Boolean(active.acknowledged_at);
  const st = STATUS_STYLES[active.status] ?? STATUS_STYLES.investigating;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#FAFAFA]">
      {/* Top Red Alert Banner */}
      {!isResolved && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-red-600 px-4 py-2.5 text-white sm:px-5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              ACTIVE {active.severity} — {active.issue_identifier}: {active.issue_title}
            </span>
          </div>

          <button
            onClick={handleAck}
            disabled={isAck || busy}
            className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-600 shadow-xs transition hover:bg-red-50 disabled:bg-emerald-50 disabled:text-emerald-700"
          >
            {isAck ? "Acknowledged" : "Acknowledge Incident"}
          </button>
        </div>
      )}

      {/* Incident Switcher if multiple */}
      {incidents.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 sm:px-6">
          {incidents.map((inc) => (
            <button
              key={inc.id}
              onClick={() => {
                setSelectedId(inc.id);
                setUpdateStatus(inc.status);
                setWorkbookReady(false);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                inc.id === active.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {inc.severity} · {inc.issue_identifier}
            </button>
          ))}
        </div>
      )}

      {/* Body Grid */}
      <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
        {error && (
          <div className="mx-auto mb-4 max-w-6xl rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left / Center Column */}
          <div className="space-y-5 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {active.severity}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.badgeCls}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${st.dotCls}`} />
                  {st.label}
                </span>
                <span className="font-mono text-[11px] font-medium text-slate-500">
                  {active.issue_identifier}
                </span>
              </div>
              <h1 className="mt-2 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                {active.issue_title}
              </h1>
            </div>

            {/* 3 Metric Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-[11px] font-medium text-slate-500">
                  Time to Acknowledge
                </p>
                <p
                  className={`mt-1.5 text-xs font-semibold ${
                    isAck ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {isAck
                    ? `Acknowledged (${formatDuration(active.created_at, active.acknowledged_at)})`
                    : `Pending (${formatDuration(active.created_at)})`}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-[11px] font-medium text-slate-500">
                  Time to Resolve
                </p>
                <p className="mt-1.5 font-mono text-xs font-semibold text-slate-900">
                  {formatDuration(active.created_at, active.resolved_at)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-[11px] font-medium text-slate-500">
                  Acknowledged By
                </p>
                <p className="mt-1.5 truncate text-xs font-semibold text-slate-900">
                  {active.acknowledged_by_email ?? "Unacknowledged"}
                </p>
              </div>
            </div>

            {/* Post Live Incident Update */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Post Live Incident Update
              </h2>

              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <div className="relative shrink-0 sm:w-40">
                  <select
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="investigating">Investigating</option>
                    <option value="identified">Identified</option>
                    <option value="monitoring">Monitoring</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <input
                  type="text"
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="e.g., Identified Redis connection pool exhaustion; restarting workers"
                  className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  disabled={busy || !updateText.trim()}
                  onClick={handlePostUpdate}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  Post Update
                </button>
              </div>
            </section>

            {/* Live Incident Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Live Incident Timeline
              </h2>

              <div className="mt-4 space-y-5">
                {active.updates.length === 0 ? (
                  <p className="text-xs text-slate-400">No updates posted yet.</p>
                ) : (
                  [...active.updates].reverse().map((item, idx, arr) => {
                    const uStyle = STATUS_STYLES[item.status] ?? STATUS_STYLES.investigating;
                    return (
                      <div key={item.id} className="relative flex gap-3.5">
                        {idx !== arr.length - 1 && (
                          <span className="absolute left-[5px] top-4 h-full w-px bg-slate-200" />
                        )}
                        <span
                          className={`relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${uStyle.dotCls}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-mono text-slate-500">
                              {formatTime(item.created_at)}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${uStyle.badgeCls}`}
                            >
                              {uStyle.label}
                            </span>
                            <span className="text-slate-400">
                              {item.author_email ? `by ${item.author_email.split("@")[0]}` : "system"}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                            {item.message}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Resolution Gate */}
          <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Incident Resolution Gate
              </h2>
              <ShieldCheck className="h-4 w-4 text-slate-400" />
            </div>

            {!workbookReady && !isResolved && (
              <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <p>
                  <strong className="font-semibold">Incident Workbook Required:</strong>{" "}
                  Document root cause and fix before resolving this incident.
                </p>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <button
                onClick={() => setWorkbookReady(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
              >
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                {workbookReady ? "Incident Workbook Ready ✓" : "Mark Workbook Ready"}
              </button>

              <button
                disabled={!workbookReady || isResolved || busy}
                onClick={handleResolve}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition ${
                  isResolved
                    ? "bg-emerald-600 text-white"
                    : workbookReady
                      ? "bg-emerald-500 text-white hover:bg-emerald-600"
                      : "cursor-not-allowed bg-emerald-100 text-emerald-700"
                }`}
              >
                {workbookReady ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                {isResolved ? "Incident Resolved" : "Mark Incident Resolved"}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}