import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { fetchIssues, type Issue } from "./api/client";
import { useBoardSocket } from "./hooks/useBoardSocket";
import ReporterPortal from "./pages/ReporterPortal";
import DeveloperWorkspace from "./pages/DeveloperWorkspace";

export default function App() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const navigate = useNavigate();

  const loadIssues = useCallback(async () => {
    try {
      const data = await fetchIssues();
      setIssues(data);
    } catch {
      // Keep UI visible even if not logged in yet
    }
  }, []);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  useBoardSocket("chakra", () => {
    loadIssues();
  });

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/issues" replace />} />
      <Route
        path="/report"
        element={<ReporterPortal issues={issues} onIssueCreated={loadIssues} />}
      />
      <Route
        path="/*"
        element={
          <DeveloperWorkspace
            issues={issues}
            onSwitchToReporter={() => navigate("/report")}
            onRefresh={loadIssues}
          />
        }
      />
    </Routes>
  );
}