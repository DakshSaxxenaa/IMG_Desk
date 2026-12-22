import { useState, useEffect } from "react";
import {
  AlertTriangle,
  ShieldCheck,
  BookOpen,
  Lock,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

interface TimelineEntry {
  id: string;
  time: string;
  badge: string;
  badgeCls: string;
  dotCls: string;
  meta: string;
  text: string;
}

const INITIAL_TIMELINE: TimelineEntry[] = [
  {
    id: "1",
    time: "19:18 IST",
    badge: "Investigating",
    badgeCls: "bg-amber-50 text-amber-700",
    dotCls: "bg-amber-500",
    meta: "posted by Aarav",
    text: "Database read replica latency spiked above 4s — checking connection pool saturation on auth nodes.",
  },
  {
    id: "2",
    time: "19:02 IST",
    badge: "SEV1 Declared",
    badgeCls: "bg-red-50 text-red-600",
    dotCls: "bg-red-500",
    meta: "automated monitor",
    text: "Health check /oauth/token failed 5 consecutive probes (HTTP 504 Gateway Timeout).",
  },
  {
    id: "3",
    time: "18:54 IST",
    badge: "Escalated",
    badgeCls: "bg-slate-100 text-slate-600",
    dotCls: "bg-slate-500",
    meta: "from CHK-142",
    text: "Incident opened and paged App Maintainers on-call rotation.",
  },
];

const STATUS_STYLES: Record<string, { badgeCls: string; dotCls: string }> = {
  Investigating: { badgeCls: "bg-amber-50 text-amber-700", dotCls: "bg-amber-500" },
  Identified: { badgeCls: "bg-indigo-50 text-indigo-700", dotCls: "bg-indigo-500" },
  Monitoring: { badgeCls: "bg-blue-50 text-blue-700", dotCls: "bg-blue-500" },
  Resolved: { badgeCls: "bg-emerald-50 text-emerald-700", dotCls: "bg-emerald-500" },
};

export default function IncidentResponse() {
  const [acknowledged, setAcknowledged] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(8 * 60 + 42);
  const [elapsedSec, setElapsedSec] = useState(24 * 60 + 10);
  const [workbookCreated, setWorkbookCreated] = useState(false);
  const [resolved, setResolved] = useState(false);

  const [updateStatus, setUpdateStatus] = useState("Investigating");
  const [updateText, setUpdateText] = useState("");
  const [timeline, setTimeline] = useState<TimelineEntry[]>(INITIAL_TIMELINE);

  useEffect(() => {
    if (resolved) return;
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (!acknowledged) {
        setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [acknowledged, resolved]);

  const formatMMSS = (total: number) => {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const formatHHMMSS = (total: number) => {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  };

  const handlePostUpdate = () => {
    if (!updateText.trim()) return;
    const now = new Date();
    const hhmm = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const style = STATUS_STYLES[updateStatus] ?? STATUS_STYLES.Investigating;

    setTimeline((prev) => [
      {
        id: String(Date.now()),
        time: `${hhmm} IST`,
        badge: updateStatus,
        badgeCls: style.badgeCls,
        dotCls: style.dotCls,
        meta: "posted by Aarav",
        text: updateText.trim(),
      },
      ...prev,
    ]);
    setUpdateText("");
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#FAFAFA]">
      {/* Top Red Alert Banner */}
      {!resolved && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-red-600 px-5 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>ACTIVE SEV1 INCIDENT — CHK-149: Chakra Login &amp; Authentication Down</span>
          </div>

          <div className="flex items-center gap-2.5">
            {!acknowledged && (
              <span className="rounded-md bg-red-800/80 px-2.5 py-1 font-mono text-[11px] font-semibold">
                Escalates in {formatMMSS(secondsLeft)}
              </span>
            )}
            <button
              onClick={() => setAcknowledged(true)}
              disabled={acknowledged}
              className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-600 shadow-xs transition hover:bg-red-50 disabled:bg-emerald-50 disabled:text-emerald-700"
            >
              {acknowledged ? "Acknowledged" : "Acknowledge Incident"}
            </button>
          </div>
        </div>
      )}

      {/* Body Grid */}
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left / Center Column */}
          <div className="space-y-5 lg:col-span-8">
            {/* Title Header */}
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  SEV1
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    resolved
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      resolved ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {resolved ? "Resolved" : "Investigating"}
                </span>
                <span className="font-mono text-[11px] font-medium text-slate-500">
                  CHK-149
                </span>
              </div>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                Chakra Login &amp; Authentication Down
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
                    acknowledged ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {acknowledged ? "Acknowledged (06m 18s)" : "Pending (06m 18s elapsed)"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-[11px] font-medium text-slate-500">
                  Time to Resolve
                </p>
                <p className="mt-1.5 font-mono text-xs font-semibold text-slate-900">
                  {formatHHMMSS(elapsedSec)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-[11px] font-medium text-slate-500">
                  Escalation Policy
                </p>
                <p className="mt-1.5 text-xs font-semibold text-slate-900">
                  15m → App Maintainers
                </p>
              </div>
            </div>

            {/* Post Live Incident Update */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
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
                    <option value="Investigating">Investigating</option>
                    <option value="Identified">Identified</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Resolved">Resolved</option>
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
                  onClick={handlePostUpdate}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Post Update
                </button>
              </div>
            </section>

            {/* Live Incident Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900">
                Live Incident Timeline
              </h2>

              <div className="mt-4 space-y-5">
                {timeline.map((item, idx) => (
                  <div key={item.id} className="relative flex gap-3.5">
                    {idx !== timeline.length - 1 && (
                      <span className="absolute left-[5px] top-4 h-full w-px bg-slate-200" />
                    )}
                    <span
                      className={`relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.dotCls}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono text-slate-500">{item.time}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.badgeCls}`}
                        >
                          {item.badge}
                        </span>
                        <span className="text-slate-400">{item.meta}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Resolution Gate */}
          <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Incident Resolution Gate
              </h2>
              <ShieldCheck className="h-4 w-4 text-slate-400" />
            </div>

            {!workbookCreated && !resolved && (
              <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <p>
                  <strong className="font-semibold">Incident Workbook Required:</strong>{" "}
                  You must document root cause and fix before resolving this incident.
                </p>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <button
                onClick={() => setWorkbookCreated(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
              >
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                {workbookCreated ? "Incident Workbook Ready ✓" : "Create Incident Workbook"}
              </button>

              <button
                disabled={!workbookCreated || resolved}
                onClick={() => setResolved(true)}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition ${
                  resolved
                    ? "bg-emerald-600 text-white"
                    : workbookCreated
                      ? "bg-emerald-500 text-white hover:bg-emerald-600"
                      : "cursor-not-allowed bg-emerald-100 text-emerald-700"
                }`}
              >
                {workbookCreated ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                {resolved ? "Incident Resolved" : "Mark Incident Resolved"}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}