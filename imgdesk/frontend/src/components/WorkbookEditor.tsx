import { useState } from "react";
import {
  Sparkles,
  Check,
  GitPullRequest,
  GitCommitHorizontal,
} from "lucide-react";

interface FollowUpItem {
  id: string;
  label: string;
  done: boolean;
}

const INITIAL_FOLLOWUPS: FollowUpItem[] = [
  {
    id: "1",
    label: "Add Prometheus alert when Redis active connections exceed 80% pool capacity",
    done: true,
  },
  {
    id: "2",
    label: "Run k6 auth load test (2,000 concurrent users) before Autumn course registration",
    done: false,
  },
];

const INITIAL_CODE = `# chakra/auth/redis_store.py
REDIS_POOL = ConnectionPool(max_connections=256, socket_timeout=2.0)

async def store_oauth_state(state_id: str, payload: dict) -> None:
    async with redis_client.pipeline(transaction=True) as pipe:
        await pipe.setex(f"oauth:state:{state_id}", 300, json.dumps(payload))
        await pipe.execute()`;

export default function WorkbookEditor() {
  const [status, setStatus] = useState<"Draft" | "Published">("Draft");
  const [promoted, setPromoted] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [summary, setSummary] = useState(
    "Chakra OAuth login outage during peak registration"
  );
  const [components, setComponents] = useState(
    "Auth Service, Redis Session Store"
  );
  const [symptoms, setSymptoms] = useState(
    "HTTP 504 Gateway Timeout on /oauth/token and infinite 302 redirect loops for students logging into Chakra."
  );
  const [rootCause, setRootCause] = useState(
    "Connection pool exhausted due to unclosed OAuth state keys under peak registration load, leaving stale session locks in Redis without TTL eviction."
  );
  const [stepsTaken, setStepsTaken] = useState(
    "Enforced a 300s TTL on OAuth state keys and increased the Redis connection pool ceiling with graceful connection release:"
  );
  const [codeSnippet, setCodeSnippet] = useState(INITIAL_CODE);
  const [verification, setVerification] = useState(
    "Verified p99 login latency dropped to 120ms across 5,000 test logins"
  );
  const [followUps, setFollowUps] = useState<FollowUpItem[]>(INITIAL_FOLLOWUPS);

  const toggleFollowUp = (id: string) => {
    setFollowUps((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleSaveDraft = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#FAFAFA]">
      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Chakra</span>
          <span className="text-slate-300">/</span>
          <span className="text-slate-500">Workbooks</span>
          <span className="text-slate-300">/</span>
          <span className="font-mono font-semibold text-slate-800">CHK-149</span>
          <span
            className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              status === "Published"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "Published" ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {status}
          </span>
          {savedNotice && (
            <span className="ml-2 text-[11px] font-medium text-emerald-600">
              Saved!
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPromoted(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              promoted
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-indigo-200 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {promoted ? "Promoted to Runbook" : "Promote to Runbook"}
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => setStatus("Published")}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            {status === "Published" ? "Published ✓" : "Publish Workbook"}
          </button>
        </div>
      </header>

      {/* Editor Body */}
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-3xl space-y-5">
          {/* 1. Overview & Impact */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              1. Overview &amp; Impact
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Summary
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Affected Components
                </label>
                <input
                  type="text"
                  value={components}
                  onChange={(e) => setComponents(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </section>

          {/* 2. Diagnosis */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">2. Diagnosis</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Symptoms
                </label>
                <textarea
                  rows={2}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Root Cause
                </label>
                <textarea
                  rows={3}
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </section>

          {/* 3. Resolution & Verification */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              3. Resolution &amp; Verification
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Steps Taken &amp; Fix
                </label>
                <textarea
                  rows={2}
                  value={stepsTaken}
                  onChange={(e) => setStepsTaken(e.target.value)}
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="overflow-hidden rounded-lg bg-[#0F172A] p-4">
                <textarea
                  rows={7}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  spellCheck={false}
                  className="w-full resize-y bg-transparent font-mono text-[11px] leading-relaxed text-slate-100 outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Verification
                </label>
                <input
                  type="text"
                  value={verification}
                  onChange={(e) => setVerification(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </section>

          {/* 4. Prevention & References */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              4. Prevention &amp; References
            </h2>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium text-slate-600">
                Prevention &amp; Follow-ups
              </label>
              <div className="space-y-2">
                {followUps.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleFollowUp(item.id)}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition hover:bg-slate-50"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        item.done
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {item.done && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span
                      className={
                        item.done ? "text-slate-800" : "text-slate-600"
                      }
                    >
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium text-slate-600">
                Linked Commits &amp; PRs
              </label>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-medium text-indigo-700">
                  <GitPullRequest className="h-3 w-3" />
                  PR #214
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700">
                  <GitCommitHorizontal className="h-3 w-3 text-slate-500" />
                  commit 8f3a19c
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}